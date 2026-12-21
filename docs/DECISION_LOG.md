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

**Decision Status:** Client assumptions confirmed – January release commitment pending.

### Agreed Assumptions

1. Advance bookings will open from 2 January.
2. Collection will take place on 14 January.
3. Collection slots will be hourly: 10 AM, 11 AM, 12 PM and 1 PM.
4. No fixed capacity limit will be applied to collection slots.
5. Customers can cancel until 13 January.
6. Cancelled orders will receive a full refund of the 50% advance payment.
7. The remaining 50% payment will be collected at the time of collection.
8. The Captain will record the remaining payment in the system.
9. The kitchen dashboard will show the number of thalis required for each collection hour.

### Required System Changes

- Advance booking for Pongal Special Thali.
- Collection date and time selection.
- 50% advance payment processing.
- Remaining payment recording at collection.
- Cancellation and full advance refund handling.
- Hourly kitchen preparation count.

### Proposed Release Impact

The following lower-priority items are proposed for deferral, subject to confirmation against the existing committed scope:

1. Advanced group-wise daily reporting.
2. Menu import report enhancements.
3. Non-critical dashboard UI improvements.

Core ordering, billing and kitchen workflows will remain prioritised.

### Revised Effort Estimate

**Preliminary estimate: 10–14 person-days.**

This includes development, payment integration, refund handling, collection payment recording, kitchen reporting and testing.

Final effort and schedule are subject to technical validation and team capacity.

### Risks

1. Payment failures and duplicate transactions.
2. Incorrect or delayed advance refunds.
3. Payment reconciliation at collection.
4. Accuracy of hourly kitchen preparation counts.
5. Impact on the existing January release schedule.

### Next Steps

- Validate the technical requirements.
- Confirm the proposed deferred items with the team.
- Confirm resource availability and January release schedule.
- Obtain final release commitment before starting implementation.
