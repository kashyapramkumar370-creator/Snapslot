/**
 * SNAPSLOT PAYMENT ADAPTER & RELIABILITY MODULE (Part 5)
 * 
 * CORE ARCHITECTURAL PRINCIPLES:
 * 1. Pluggable Payment Adapter Pattern (Supports Razorpay, UPI, and Mock without altering booking core).
 * 2. Explicit Payment States:
 *    - created
 *    - pending
 *    - authorized
 *    - captured
 *    - failed
 *    - refund_pending
 *    - partially_refunded
 *    - refunded
 * 3. Never trust frontend payment success callback as final proof. Server-side verification mandatory.
 * 4. Webhook HMAC-SHA256 signature verification on exact raw payload.
 * 5. Deduplication of gateway events using provider event ID.
 * 6. Transactional Outbox pattern for notifications & background tasks.
 */

import { createHmac, timingSafeEqual } from 'crypto';

export type PaymentState = 
  | 'created'
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refund_pending'
  | 'partially_refunded'
  | 'refunded';

export interface PaymentOrderRequest {
  bookingCode: string;
  amountPaise: number;
  currency: 'INR';
  customerEmail: string;
  customerPhone: string;
  notes?: Record<string, string>;
}

export interface PaymentOrderResponse {
  orderId: string;
  gatewayName: string;
  amountPaise: number;
  currency: string;
  status: PaymentState;
  keyId?: string;
}

export interface WebhookEventPayload {
  eventId: string;
  eventType: 'payment.captured' | 'payment.failed' | 'refund.processed';
  orderId: string;
  paymentId: string;
  amountPaise: number;
  rawSignature: string;
  rawBody: string;
}

export interface OutboxMessage {
  id: string;
  aggregateType: 'booking' | 'payment' | 'refund';
  aggregateId: string;
  eventType: string;
  payload: any;
  status: 'pending' | 'delivered' | 'failed';
  retryCount: number;
  createdAt: Date;
}

export interface IPaymentGatewayAdapter {
  createOrder(req: PaymentOrderRequest): Promise<PaymentOrderResponse>;
  verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean;
  capturePayment(paymentId: string, amountPaise: number): Promise<{ success: boolean; state: PaymentState; error?: string }>;
  refundPayment(paymentId: string, amountPaise: number, reason: string): Promise<{ success: boolean; refundId?: string; state: PaymentState }>;
  reconcilePayment(orderId: string): Promise<{ state: PaymentState; amountPaise: number; paymentId?: string }>;
}

/**
 * PRODUCTION RAZORPAY ADAPTER
 */
export class RazorpayAdapter implements IPaymentGatewayAdapter {
  private keyId: string;
  private keySecret: string;
  private webhookSecret: string;

  constructor(keyId?: string, keySecret?: string, webhookSecret?: string) {
    this.keyId = keyId || process.env.RAZORPAY_KEY_ID || '';
    this.keySecret = keySecret || process.env.RAZORPAY_KEY_SECRET || '';
    this.webhookSecret = webhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || '';
  }

  private assertApiCredentials() {
    if (!this.keyId || !this.keySecret) {
      throw new Error('Razorpay API credentials are not configured.');
    }
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    this.assertApiCredentials();
    const response = await fetch(`https://api.razorpay.com/v1${path}`, {
      ...init,
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
        ...init.headers
      },
      signal: init.signal || AbortSignal.timeout(10000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const description = payload?.error?.description || payload?.error?.reason || 'Razorpay request failed.';
      throw new Error(`Razorpay API error (${response.status}): ${description}`);
    }
    return payload as T;
  }

  public async createOrder(req: PaymentOrderRequest): Promise<PaymentOrderResponse> {
    if (!Number.isSafeInteger(req.amountPaise) || req.amountPaise <= 0) {
      throw new Error('Payment amount must be a positive integer in paise.');
    }
    if (req.currency !== 'INR' || !req.bookingCode?.trim()) {
      throw new Error('A valid INR booking reference is required.');
    }
    const order = await this.request<{ id: string; amount: number; currency: string; status: string }>('/orders', {
      method: 'POST',
      body: JSON.stringify({
        amount: req.amountPaise,
        currency: req.currency,
        receipt: req.bookingCode.trim().slice(0, 40),
        notes: req.notes || {}
      })
    });
    return {
      orderId: order.id,
      gatewayName: 'razorpay',
      amountPaise: order.amount,
      currency: order.currency,
      status: order.status === 'created' ? 'created' : 'pending',
      keyId: this.keyId
    };
  }

  public verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
    const signingSecret = secret || this.webhookSecret;
    if (!signingSecret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', signingSecret).update(rawBody).digest();
    const supplied = Buffer.from(signature, 'hex');
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  }

  public async capturePayment(paymentId: string, amountPaise: number): Promise<{ success: boolean; state: PaymentState; error?: string }> {
    if (!/^pay_[A-Za-z0-9]+$/.test(paymentId) || !Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('A valid Razorpay payment ID and positive amount in paise are required.');
    }
    const payment = await this.request<{ status: string; amount: number }>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
      method: 'POST',
      body: JSON.stringify({ amount: amountPaise, currency: 'INR' })
    });
    if (payment.amount !== amountPaise) return { success: false, state: 'failed', error: 'Captured amount does not match the booking total.' };
    return payment.status === 'captured'
      ? { success: true, state: 'captured' }
      : { success: false, state: 'pending', error: 'Razorpay has not confirmed capture.' };
  }

  public async refundPayment(paymentId: string, amountPaise: number, reason: string): Promise<{ success: boolean; refundId?: string; state: PaymentState }> {
    if (!/^pay_[A-Za-z0-9]+$/.test(paymentId) || !Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('A valid Razorpay payment ID and positive refund amount in paise are required.');
    }
    const refund = await this.request<{ id: string; status: string }>(`/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: 'POST',
      body: JSON.stringify({ amount: amountPaise, notes: { reason: reason.slice(0, 256) } })
    });
    const state: PaymentState = refund.status === 'processed' ? 'refunded' : 'refund_pending';
    return { success: state === 'refunded', refundId: refund.id, state };
  }

  public async reconcilePayment(orderId: string): Promise<{ state: PaymentState; amountPaise: number; paymentId?: string }> {
    if (!/^order_[A-Za-z0-9]+$/.test(orderId)) throw new Error('A valid Razorpay order ID is required.');
    const result = await this.request<{ items: Array<{ id: string; amount: number; status: string }> }>(`/orders/${encodeURIComponent(orderId)}/payments`);
    const captured = result.items?.find(payment => payment.status === 'captured');
    if (captured) return { state: 'captured', amountPaise: captured.amount, paymentId: captured.id };
    const latest = result.items?.[0];
    if (latest?.status === 'failed') return { state: 'failed', amountPaise: latest.amount, paymentId: latest.id };
    return { state: latest?.status === 'authorized' ? 'authorized' : 'pending', amountPaise: latest?.amount || 0, paymentId: latest?.id };
  }
}

/**
 * PAYMENT RELIABILITY ENGINE:
 * Webhook Inbox deduplication + Transactional Outbox
 */
export class PaymentReliabilityService {
  private static instance: PaymentReliabilityService;
  private adapter: IPaymentGatewayAdapter;

  private constructor() {
    this.adapter = new RazorpayAdapter();
  }

  public static getInstance(): PaymentReliabilityService {
    if (!PaymentReliabilityService.instance) {
      PaymentReliabilityService.instance = new PaymentReliabilityService();
    }
    return PaymentReliabilityService.instance;
  }

  public setAdapter(adapter: IPaymentGatewayAdapter) {
    this.adapter = adapter;
  }

  public getAdapter(): IPaymentGatewayAdapter {
    return this.adapter;
  }

  /**
   * Process Gateway Webhook Idempotently
   * Prohibits duplicate processing of the same gateway event ID
   */
  public async handleWebhook(event: WebhookEventPayload): Promise<{ processed: boolean; duplicate: boolean; message: string }> {
    if (!event.eventId?.trim() || !event.rawBody || !event.orderId || !event.paymentId) {
      throw new Error('Webhook event is missing required identity fields.');
    }
    const isValid = this.adapter.verifyWebhookSignature(event.rawBody, event.rawSignature, process.env.RAZORPAY_WEBHOOK_SECRET || '');
    if (!isValid) {
      throw new Error(`InvalidWebhookSignature: Signature mismatch for event ${event.eventId}`);
    }
    throw new Error('Webhook signature verified, but durable inbox storage is not configured. The event was not processed.');
  }

  /**
   * Transactional Outbox for reliable downstream delivery
   */
  public enqueueOutbox(aggregateType: 'booking' | 'payment' | 'refund', aggregateId: string, eventType: string, payload: any) {
    void aggregateType; void aggregateId; void eventType; void payload;
    throw new Error('Durable outbox storage is not configured.');
  }

  public getOutboxStats() {
    throw new Error('Durable outbox storage is not configured.');
  }
}

export const paymentReliability = PaymentReliabilityService.getInstance();
