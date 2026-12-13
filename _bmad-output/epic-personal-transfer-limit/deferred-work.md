- source_plan: `tickets/story-a-payment-above-the-limit-is-stopped-and-the-customer-knows-plan.md`
  summary: A payment to a receiver that does not exist may debit the sender, leave the transaction pending, write no record and stay out of used today.
  evidence: Unverified (maybe-false, medium if true). The API accepts any string as `receiverId` and credits the receiver after debiting the sender; this predates story 1. Settle by posting a payment to an unknown `receiverId` and reading the sender's balance, the transaction status and the records.
- source_plan: `tickets/story-a-payment-above-the-limit-is-stopped-and-the-customer-knows-plan.md`
  summary: The API drops the cents of an amount, so $999.99 is stored as $999 and $0.50 is rejected as not above zero.
  evidence: `isTransactionPayloadValidator` applies `toInt()` to `amount`, and the payment form accepts decimals. This predates story 1; story 1 only made the app say that such an amount is not valid.
