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

**Decision Status:** Client Requirements Confirmed – Exact January Milestone Dates and Final Technical Effort Confirmation Pending.

### Agreed Assumptions

1. Advance bookings will open from 2 January.
2. Collection will take place on 14 January.
3. Collection slots will be hourly: 10 AM, 11 AM, 12 PM and 1 PM.
4. No fixed capacity limit will be applied to collection slots.
5. Customers can cancel their advance bookings until 13 January.
6. Cancellations made on or before 13 January will receive a full refund of the 50% advance payment.
7. Cancellations made after 13 January will not be eligible for a refund.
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
| Cancellation deadline | 13 January |
| Cancellation on or before 13 January | Full refund of 50% advance |
| Cancellation after 13 January | No refund |

### Release Allocation

The following release allocation was confirmed based on the additional client decisions.

**January Release – Core Functionality**

- Core ordering workflows.
- Billing functionality.
- Kitchen workflows.
- Pongal Special Thali advance booking and associated payment, cancellation and kitchen requirements, subject to final technical validation and milestone confirmation.

**February Release – Deferred Enhancements**

1. Advanced group-wise daily reporting.
2. Menu import report enhancements.
3. Non-critical dashboard UI improvements.

These items are allocated to the February release to prioritise core ordering, billing and kitchen functionality in January.

### Preliminary Effort Estimate

**Preliminary estimate: 10–14 person-days.**

The preliminary estimate includes:

- Development.
- Payment integration.
- Advance payment and refund handling.
- Collection payment recording by the Captain.
- Kitchen reporting.
- Testing.

The 10–14 person-day estimate currently covers the agreed 13 January cancellation deadline and full refund policy for eligible cancellations.

**Estimate Status:** Preliminary – final technical validation pending.

The estimate may need to be revised if technical validation identifies additional work, particularly:

1. Payment gateway limitations or additional work required to support refunds.
2. Additional refund processing or payment reconciliation requirements.
3. Unidentified integration or testing requirements.
4. Changes to the agreed booking, payment or cancellation scope.

Any impact on the estimate will be communicated with the reason and revised effort before the estimate is treated as final.

### January Delivery Milestone

**Scope:** Core ordering, billing and kitchen functionality.

**Delivery Date:** Pending team schedule and resource availability confirmation.

A single firm January delivery date is still to be confirmed. The date must be validated against the implementation plan and resource availability before being communicated as a committed milestone.

### Risks

1. Payment failures and duplicate transactions.
2. Incorrect or delayed advance refunds.
3. Payment reconciliation at collection.
4. Accuracy of hourly kitchen preparation counts.
5. Impact on the existing January release schedule.
6. Ensuring that cancellations after 13 January are correctly handled without triggering refunds.
7. Payment gateway or integration limitations that may affect the preliminary effort estimate.
8. Additional technical requirements identified during validation that may affect delivery effort or schedule.

### Next Steps

- Validate the technical requirements, including payment and refund workflows.
- Confirm whether the payment gateway supports the agreed refund process.
- Finalise the technical effort estimate after validation.
- Confirm resource availability and the exact January delivery date for core ordering, billing and kitchen functionality.
- Validate the January and February release allocation with the team.
- Communicate any estimate or schedule changes, with the reasons, before making the final commitment.

### Client Confirmation Status

The client requirements covering advance booking, payment collection, cancellation policy and release allocation have been confirmed.

The following details are explicitly recorded:

- The Captain will collect the remaining 50% payment at pickup and record it in the system.
- Cancellations on or before 13 January will receive a full refund of the 50% advance payment.
- Cancellations after 13 January will not receive a refund.
- The preliminary 10–14 person-day estimate includes the agreed cancellation deadline and refund handling.

**Pending:**
1. Final technical validation and confirmation of the 10–14 person-day estimate.
2. A firm single-date January delivery commitment for core ordering, billing and kitchen functionality.
