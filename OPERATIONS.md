# SnapSlot – Partner & Customer Operations Manual

## 1. Human Operations That Software Cannot Replace (Part 14)

While SnapSlot automates booking, hold allocation, and single-use QR verification, **the following 14 critical operations must be executed by SnapSlot's human operations team**:

1. **Physical Hotel Verification & Onboarding Audits**:
   - On-site inspection of property trade licenses, fire safety certificates, room hygiene, and physical room numbers before approving listings.
2. **Hotel Partner Legal Agreements**:
   - Execution of binding partner hospitality contracts, commission terms, cancellation liabilities, and DPDP compliance covenants.
3. **Training Reception Staff**:
   - In-person and video training of front-desk duty managers on terminal usage, 30-second screen privacy, and guest ID matching.
4. **Room Cleanliness & Quality Spot-Checks**:
   - Random mystery audits evaluating linen cleanliness, AC functionality, and Wi-Fi speed.
5. **Partner Availability Reconciliation**:
   - Weekly reconciliation calls with hotel management to sync offline blockings with online availability.
6. **Customer Support & 24/7 Escalation Desk**:
   - Human support agents handling transit travelers with delayed trains or urgent room reassignments.
7. **Booking Dispute Resolution**:
   - Direct mediation between guest and hotel management in cases of early arrival or room condition complaints.
8. **Refund Supervision & Chargeback Defense**:
   - Daily supervision of automated gateway refunds and providing evidence for bank chargeback disputes.
9. **Luggage Custody Incidents**:
   - Manual investigation and BagShield compensation claims for delayed or damaged suitcases.
10. **Staff Terminal Device Onboarding**:
    - Hardware authorization, device binding, and revoking terminal credentials when front-desk staff depart.
11. **Fraud Investigation**:
    - Investigating suspicious booking spikes, credit card anomalies, or partner self-booking collusion.
12. **Legal & Privacy Compliance**:
    - Ongoing reviews of customer consent, Aadhaar masking guidelines, and local police register regulations.
13. **Daily Bank & Gateway Reconciliation**:
    - Matching Razorpay settlements against bank statements and platform commission ledgers.
14. **Service Quality Monitoring**:
    - Reviewing customer ratings and issuing formal suspension notices to underperforming properties ($<3.8\text{ stars}$).

---

## 2. Real-World Operational Runbooks (Part 9)

### Runbook 1: Room Cleaning Turnover Delay
- **Trigger**: Housekeeping has not completed room turnover by the guest's booked slot.
- **Workflow**:
  1. Staff logs delay via terminal.
  2. System records an incident ticket (`handleTurnoverDelay`).
  3. Guest is offered executive lounge access + 10 SnapCash coins per minute of delay.
  4. If delay exceeds 30 minutes, partner must upgrade guest to an executive suite or SnapSlot rebooks at an adjacent partner hotel at the partner's expense.

### Runbook 2: Guest Overstay Beyond Booked Hours
- **Trigger**: Guest remains in room beyond checkout time.
- **Workflow**:
  1. Staff triggers overstay report via terminal.
  2. System calculates hourly rate + 25% operational disruption surcharge (`handleOverstay`).
  3. Automated payment link sent to guest; duty manager verifies key handover.

### Runbook 3: Accidental Check-in Rollback
- **Trigger**: Staff accidentally verifies the wrong guest voucher.
- **Workflow**:
  1. Duty Manager enters administrative PIN to execute rollback (`rollbackAccidentalCheckin`).
  2. Token is marked revoked and a fresh single-use cryptographic token is immediately issued to the legitimate guest.
  3. Incident logged to audit trail with Duty Manager ID.

### Runbook 4: Luggage Bag Custody Handover
- **Trigger**: Customer drops off luggage at partner storage point.
- **Workflow**:
  1. Host attaches physical SnapSlot BagShield tag (`BAG-TAG-[CODE]-[N]`).
  2. Two-way QR scan executed between traveler and host.
  3. Release prohibited without return scan and matching security tag.
