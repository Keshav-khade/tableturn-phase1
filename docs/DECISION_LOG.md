# Decision Log – TableTurn

## Decision 1: Captain Confirmation for Table Orders

**Decision Date:** 17 December 2026

**Decision Status:** Confirmed by Client

### Agreed Workflow

1. The first order from a table requires Captain confirmation before reaching the kitchen.
2. Subsequent orders from the same table go directly to the kitchen while the table remains open.
3. When the table is closed and a new session starts, the first order requires Captain confirmation again.

### Reason

This rule was agreed to prevent prank orders from being sent from empty tables, following the Adyar college test.

### Client Agreement

Agreed by Mr. R. Venkatesan and Divya on 17 December 2026.

---

## Decision 2: Pongal Special Thali Advance Booking

**Decision Date:** 21 December 2026

**Decision Status:** Confirmed and Accepted by Client – Divya

### Agreed Assumptions

1. Advance bookings will open from 2 January 2027.
2. Collection will take place on 14 January 2027.
3. Collection slots will be hourly: 10 AM, 11 AM, 12 PM and 1 PM.
4. No fixed capacity limit will be applied to collection slots.
5. Customers can cancel their advance bookings until 13 January 2027.
6. Cancellations made on or before 13 January 2027 will receive a full refund of the 50% advance payment.
7. Cancellations made after 13 January 2027 will not be eligible for a refund.
8. Customers will pay 50% of the total amount as an advance during booking.
9. The remaining 50% payment must be collected by the Captain at the time of pickup.
10. The Captain must record the remaining payment in the system.
11. The kitchen dashboard will show the number of thalis required for each collection hour.

### Required System Changes

- Advance booking for Pongal Special Thali.
- Collection date and time selection.
- 50% advance payment processing.
- Remaining 50% payment collection at pickup.
- Captain functionality to record the remaining payment in the system.
- Cancellation and full advance refund handling according to the agreed deadline.
- Hourly kitchen preparation count.

### Payment and Cancellation Policy

| Scenario | Agreed Policy |
|---|---|
| Advance payment | 50% during booking |
| Remaining payment | 50% at pickup |
| Payment collection responsibility | Captain |
| Payment recording | Captain records payment in the system |
| Cancellation deadline | 13 January 2027 |
| Cancellation on or before 13 January | Full refund of 50% advance |
| Cancellation after 13 January | No refund |

### Release Allocation

The following release allocation was accepted by the client.

**January Release – Core Functionality**

- Core ordering workflows.
- Billing functionality.
- Kitchen workflows.
- Pongal Special Thali advance booking and associated payment, cancellation, refund and kitchen requirements.

**February Release – Deferred Enhancements**

1. Advanced group-wise daily reporting.
2. Menu import report enhancements.
3. Non-critical dashboard UI improvements.

These enhancements have been moved to February to prioritise the January release scope.

### Final Effort Estimate

**Estimated Effort: 10–14 person-days.**

**Maximum Effort Cap: 18 person-days.**

The estimate covers the agreed scope, including:

- Development.
- Payment integration.
- Advance payment and refund handling.
- Collection payment recording by the Captain.
- Kitchen reporting.
- Testing.
- The 13 January cancellation deadline and full refund for eligible cancellations.

**Possible causes of additional effort, up to the agreed cap:**

1. Payment gateway limitations or additional integration work.
2. Additional refund processing and verification requirements.
3. Payment reconciliation involving advance payments, refunds and the remaining 50% collected at pickup.

The agreed maximum effort cap is 18 person-days for the approved scope. Any change beyond the agreed scope must be discussed with the client before additional work is undertaken.

### January Delivery Milestone

**Scope:** Core ordering, billing and kitchen functionality.

**Committed Delivery Date: 8 January 2027**

The delivery date was confirmed in writing to the client and acknowledged by Divya.

### Risks

1. Payment failures and duplicate transactions.
2. Incorrect or delayed advance refunds.
3. Payment reconciliation at collection.
4. Accuracy of hourly kitchen preparation counts.
5. Impact on the January release schedule.
6. Ensuring that cancellations after 13 January are correctly handled without triggering refunds.
7. Payment gateway or integration limitations.
8. Additional technical requirements within the agreed scope that may affect the effort.

### Next Steps

- Update the Decision Log with the final client-approved assumptions.
- Confirm task ownership and implementation responsibilities within the team.
- Implement advance booking, payment and cancellation workflows.
- Implement Captain payment recording at pickup.
- Implement hourly kitchen preparation counts.
- Complete integration testing and release testing.
- Track development progress against the 8 January 2027 delivery commitment.
- Keep the agreed 18 person-day maximum cap in view.
- Prepare the February deferred enhancements separately.

### Client Confirmation Status

**Status: Accepted by Client – Divya**

The client has explicitly accepted the Pongal Special Thali change for the January release on the agreed terms.

The following points have been confirmed:

- Core ordering, billing and kitchen delivery date: 8 January 2027.
- Effort estimate: 10–14 person-days.
- Maximum effort cap: 18 person-days.
- Captain collects the remaining 50% payment at pickup and records it in the system.
- Cancellations on or before 13 January 2027 receive a full refund of the 50% advance.
- Cancellations after 13 January 2027 receive no refund.
- Pongal Special Thali advance booking and related payment, cancellation and kitchen requirements are included in the January release.
- Advanced group-wise daily reporting, menu import report enhancements and non-critical dashboard UI improvements are moved to February.

**Client Acceptance Reference:** Divya's written acceptance email dated 21 December 2026.
