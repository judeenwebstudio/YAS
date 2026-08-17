# YAS Qikink fulfilment runbook

## Safety modes

- `mock`: local adapter only; never calls Qikink.
- `sandbox`: uses `QIKINK_SANDBOX_URL` with the confirmed project sandbox contract.
- `live`: requires all of `QIKINK_MODE=live`, `QIKINK_LIVE_ENABLED=true`, an explicit HTTPS `QIKINK_API_URL`, and server-only client credentials.

Live mode must first be checked against Qikink's account-specific current API documentation and approved credentials. The public documentation contract could not be authoritatively verified during implementation.

## Admin workflow

1. Customer order stays local.
2. Admin opens **Orders → order details**.
3. COD orders are explicitly approved.
4. Admin clicks **Send to Qikink**.
5. The server validates the local order, address, mobile, PIN, quantities and every `qikinkSku`.
6. A unique fulfilment record claims submission before the provider call.
7. Success stores the Qikink order ID. Failure stores a sanitized error and exposes a bounded manual retry.
8. **Refresh Fulfilment Status** retrieves stored provider status and available courier/AWB/tracking data.

No customer checkout, COD approval, Razorpay callback, or webhook automatically submits an order to Qikink.

## Known provider-contract limitations

- Qikink PIN serviceability is not exposed by the confirmed project API contract. Checkout validates only the six-digit Indian PIN format and does not claim provider serviceability.
- No confirmed cancellation endpoint is implemented. A local cancellation must not be treated as cancellation of an already submitted Qikink order; operations must reconcile it with Qikink first.
- The confirmed status response supports status, AWB and tracking link. Shipped/delivered timestamps are not invented when the provider does not return them.
- The confirmed API contract does not expose a provider idempotency header. Local concurrency and repeat-click duplication are prevented. An ambiguous network timeout after provider acceptance must be reconciled in Qikink before retrying.
- The configured sandbox account accepted the corrected address fields and required line-item price, but the canonical live `qikinkSku` is not present in its separate My Products catalogue. Sandbox catalogue lookup then required a `print_type_id` that is not available in the current product mapping. The integration therefore stops rather than inventing that value.

## COD and inventory

Qikink acceptance does not mark COD paid. Order, payment, COD review, fulfilment and shipment statuses remain separate. Stock restoration for a later COD cancellation belongs to the cancellation workflow.
