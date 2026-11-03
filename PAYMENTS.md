# SnapSlot – Payment Reliability & Reconciliation Architecture

## 1. Pluggable Payment Adapter Pattern

To prevent vendor lock-in with Indian payment providers, payment gateway interactions are abstracted behind the `IPaymentGatewayAdapter` interface (`src/backend/modules/payment/paymentAdapter.ts`):

```typescript
export interface IPaymentGatewayAdapter {
  createOrder(req: PaymentOrderRequest): Promise<PaymentOrderResponse>;
  verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean;
  capturePayment(paymentId: string, amountPaise: number): Promise<{ success: boolean; state: PaymentState; error?: string }>;
  refundPayment(paymentId: string, amountPaise: number, reason: string): Promise<{ success: boolean; refundId?: string; state: PaymentState }>;
  reconcilePayment(orderId: string): Promise<{ state: PaymentState; amountPaise: number; paymentId?: string }>;
}
```

Implementations:
- `RazorpayAdapter`: Production adapter integrating Razorpay Orders, UPI, and Cards.
- `MockGatewayAdapter`: Offline deterministic test adapter for automated CI/CD load benchmarks.

---

## 2. Server-Side Payment Verification (No Frontend Trust)

> [!WARNING]
> Frontend payment success callbacks (e.g. `handler(response)`) are **NEVER** trusted as final proof of payment. Booking confirmation strictly requires server-side cryptographic verification or an authenticated webhook from the payment gateway.

---

## 3. Webhook Security & Event Deduplication

1. **HMAC-SHA256 Signature Verification**: The webhook endpoint verifies the `X-Razorpay-Signature` against the exact raw, unparsed request body using the shared `RAZORPAY_WEBHOOK_SECRET`.
2. **Webhook Deduplication Inbox (`payment_webhook_inbox`)**:
   - Every incoming event is logged by `gateway_event_id`.
   - If a duplicate event arrives (due to gateway retries), the system returns `HTTP 200 OK` idempotently without reprocessing the payment capture or booking confirmation.
3. **Out-of-Order Events**: If a capture event arrives before the order record exists, it is queued in the inbox with status `pending_order_sync`.

---

## 4. The 8 Explicit Payment States

```
[created] ──► [pending] ──► [authorized] ──► [captured] ──► [refund_pending] ──► [refunded]
                  │                                                  │
                  ▼                                                  ▼
               [failed]                                    [partially_refunded]
```

1. `created`: Server-side order ID generated with exact amount in paise.
2. `pending`: Awaiting customer action on UPI app or netbanking.
3. `authorized`: Funds authorized by issuing bank, awaiting capture.
4. `captured`: Funds successfully settled into SnapSlot escrow.
5. `failed`: Payment declined by bank or customer cancelled.
6. `refund_pending`: Cancellation approved; refund queued for gateway dispatch.
7. `partially_refunded`: Partial deduction for late cancellation fees.
8. `refunded`: 100% full cash refund settled back to customer bank account.

---

## 5. Transactional Event Outbox Pattern

To ensure reliable background processing without distributed two-phase commits:
1. When payment state updates, an event is atomically written to the `notification_outbox` table in the same PostgreSQL transaction.
2. An asynchronous worker polls the outbox, dispatches customer WhatsApp/SMS receipts, and marks the outbox record as `delivered`.
3. If the worker crashes or restarts, messages are safely retried with exponential jitter backoff without duplicate charges.
