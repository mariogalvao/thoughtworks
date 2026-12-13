---
id: 1
type: story
title: "A payment above the limit is stopped, and the customer knows why"
parent: epic-personal-transfer-limit
covers: [REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-12, REQ-27, REQ-28, REQ-29, REQ-35, REQ-36]
okrs: [KR-1]
invariants: [INV-1, INV-2, INV-3, INV-4]
context: [_bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md]
after: []
refined: true
hitl: false
risk: high
---

# A payment above the limit is stopped, and the customer knows why

## Description

Every customer has a $1,000 daily ceiling on payments. The API refuses a payment above it, the app shows the limit, used today and available today instead of the payment confirmation, and each payment attempt is recorded. This is the first story of the epic and needs none of the others.

## Requirements

- **REQ-01 — Default limit:** The API shall give every customer a limit of $1,000 until the customer sets another value.
- **REQ-02 — Used today:** The API shall compute used today as the payments the customer sent plus the payment requests the customer accepted in the current UTC calendar day.
- **REQ-03 — Within the limit:** WHEN a payment attempt keeps used today at or below the limit, the API shall complete the payment attempt with today's balances, notification and transaction-list entry.
- **REQ-04 — Refuse above the limit:** IF a payment attempt takes used today above the limit, THEN the API shall refuse the payment attempt.
- **REQ-35 — Amount above zero:** IF a payment attempt has an amount that is not above zero, THEN the API shall reject the payment attempt.
- **REQ-05 — One at a time:** The API shall evaluate the payment attempts of one customer one at a time.
- **REQ-06 — Refusal content:** IF the API refuses a payment attempt because of the limit, THEN the API shall return the limit, used today and available today.
- **REQ-07 — Refusal code:** IF the API refuses a payment attempt because of the limit, THEN the API shall return an error code that no other refusal uses.
- **REQ-08 — No balance change:** IF the API refuses a payment attempt because of the limit, THEN the API shall change no balance.
- **REQ-09 — No notification:** IF the API refuses a payment attempt because of the limit, THEN the API shall create no notification.
- **REQ-10 — No history entry:** IF the API refuses a payment attempt because of the limit, THEN the API shall add no entry to the transaction list.
- **REQ-12 — Refusal message:** WHEN the app receives a refusal by the limit, the app shall show the limit, used today and available today.
- **REQ-29 — No false confirmation:** IF the app receives a refusal by the limit, THEN the app shall not show the payment confirmation.
- **REQ-36 — Rejected amount message:** IF the API rejects a payment attempt because of its amount, THEN the app shall show that the amount is not valid.
- **REQ-27 (KR-1) — Record every attempt:** The API shall write one record for every payment attempt, with the outcome of the payment attempt.
- **REQ-28 (KR-1) — Record the refusal code:** IF the API refuses a payment attempt because of the limit, THEN the API shall write the error code of REQ-07 in the record.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Daily ceiling), `INV-2` (Every path that sends money; payments only in this story), `INV-3` (Refusal moves no money), `INV-4` (Refusal is private)
- Scope of this story: a payment attempt here is a payment. The acceptance of a payment request arrives with story 2.
- Must not change: creating a payment request. It sends no money, so the limit does not apply to it.
- Must not change: accepting or rejecting a payment request.
- Must not change: the payment confirmation for a payment that completes.
- Must not add: a link from the refusal message to My Account. REQ-13 arrives with story 3.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | A customer from the seed data, who never set a limit, has sent $800 today and tries to pay $300 | The refusal returns limit $1,000 | Automated API test |
| REQ-01, new customer | A customer who signs up after this story is built tries to pay $1,500 | The refusal returns limit $1,000 | Automated API test |
| REQ-02 | Ana sent $500 at 23:59 UTC yesterday and $200 at 00:01 UTC today. Today she also received $400 and created a payment request for $300. She tries to pay $900 | Refused with used today $200. The $500, the $400 and the $300 do not count | Automated API test |
| REQ-03 | Ana has used $200 today and pays $300 | The payment completes. Balances, the recipient's notification and the transaction-list entry are the same as before this story | Automated API test |
| REQ-03, edge | Ana has used $800 today and pays $200 | The payment completes. A payment of $1 is then refused with used today $1,000 | Automated API test |
| REQ-04 | Ana has used $800 today and tries to pay $300 | The API refuses the payment | Automated API test |
| REQ-04, edge | Ana has used $0 today and tries to pay $1,500 | The API refuses the payment | Automated API test |
| REQ-35 | Ana has used $0 today. She submits a payment of $0, then a payment of -$50 | The API rejects both. No balance changes. A payment of $1,001 is then refused with used today $0 | Automated API test |
| REQ-05 | Ana has used $0 today. Two payments of $600 arrive at the same time | One completes. The other is refused with used today $600 | Automated API test |
| REQ-06 | The refused payment of $300 with $800 used | The response holds limit $1,000, used today $800 and available today $200 | Automated API test |
| REQ-07 | The same refusal, compared with a rejected amount (REQ-35) and with a request that is not signed in | Only the refusal by the limit carries its error code | Automated API test |
| REQ-08, INV-3 | Balances of Ana and of the recipient before and after the refusal | Both balances are unchanged. No bank transfer is created | Automated API test |
| REQ-09, INV-4 | The recipient's notifications before and after the refusal | No new notification | Automated API test |
| REQ-10, INV-4 | Ana's, her contacts' and the public transaction lists before and after the refusal | No new entry in any of them | Automated API test |
| REQ-12 | In the app, Ana has used $800 today and submits a payment of $300 | The app shows limit $1,000, used today $800 and available today $200 | UI test |
| REQ-29 | The same submission in the app | The app shows neither the "Transaction Submitted!" message nor the Complete step | UI test |
| REQ-36 | In the app, Ana submits a payment of $0, then a payment of -$50 | Each time the app shows a message that the amount is not valid. It shows neither the "Transaction Submitted!" message nor the Complete step | UI test |
| REQ-03 in the app | In the app, Ana has used $200 today and submits a payment of $300 | The app shows the usual confirmation and nothing about the limit | UI test |
| REQ-27 (KR-1) | One completed payment and one payment refused by the limit | The API's records hold two new records, one with outcome completed and one with outcome refused | Automated test that reads the API's records where the builder keeps them |
| REQ-28 (KR-1) | The record of the refused payment | The record holds the error code of REQ-07 | Automated test that reads the API's records where the builder keeps them |

Verify: Signed in as a customer who has sent $800 today, try to pay $300: the app shows limit $1,000, used today $800 and available today $200, with no payment confirmation, and no balance, notification or transaction-list entry changes. A payment of $200 then completes as usual.

## References

- parent — _bmad-output/epic-personal-transfer-limit/epic-personal-transfer-limit.md, section Requirements
- prd — _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md, journeys UJ-1 and UJ-2; Rules, edge cases and failure modes, cases 1 to 4, 11 to 13, 16 and 18

## Notes

- Assumption: No UX design exists for this epic. The builder places the refusal message with the app's existing screens and components.
- Assumption: Where the API keeps its records is the builder's choice (epic Notes). No screen and no transaction-list endpoint returns them.
- Open question: Does a payment attempt rejected under REQ-35 get a record? This is part of OQ-3 in the epic. This story checks no record for a rejected attempt, either way.
- Risk is high because this story sits in the path of every payment: a wrong build blocks payments that are within the limit, or lets one above it through.
- Check beyond the criteria (high risk): the existing unit tests and API tests for transactions still pass. Where one sends a payment above $1,000 or of $0, the builder changes only the amount and names the test in the plan.
- Decision: 2026-12-13 — When the API rejects an amount (REQ-35), the app handles the error and shows a friendly message (REQ-36). Product owner's call.
