---
type: epic
title: "Personal Transfer Limit"
parent: none
okrs: ["KR-1"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4", "INV-5"]
sources:
  - _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md
  - _bmad-output/epic-personal-transfer-limit/brief-personal-transfer-limit/brief-personal-transfer-limit.md
companions:
  - _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md
after: []
refined: true
risk: high
---

# Personal Transfer Limit

## Description

Every customer gets a daily limit on the total they can send, enforced by the API on payments and on acceptances of payment requests. The limit is quick to lower and slow to raise. Journeys, edge cases and shared nouns are in the [Epic PRD](prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md); the reasoning is in the [product brief](brief-personal-transfer-limit/brief-personal-transfer-limit.md).

## Outcome

A customer who is deceived, or whose unlocked phone is taken, loses at most the daily limit, while fewer than 5% of payment attempts are refused by the limit.

## OKRs

| ID | Measure | Target | How measured | Owning stories |
| --- | --- | --- | --- | --- |
| KR-1 | Refusal rate: payment attempts refused by the limit ÷ payment attempts, per month | Fewer than 5% (one band only) | Outside the app, from the API's records | S1, S2 |

## Invariants

- **INV-1 — Daily ceiling:** The API shall not complete a payment attempt that takes used today above the customer's limit.
- **INV-2 — Every path that sends money:** The API shall apply the limit to every payment and to every acceptance of a payment request.
- **INV-3 — Refusal moves no money:** IF the API refuses a payment attempt because of the limit, THEN the API shall change no balance.
- **INV-4 — Refusal is private:** IF the API refuses a payment attempt because of the limit, THEN the API shall show the refusal to no one but the customer.
- **INV-5 — Slow increase:** The API shall not apply a pending increase before the 24-hour wait ends.

## Requirements

**Enforcing the limit**

- **REQ-01 — Default limit:** The API shall give every customer a limit of $1,000 until the customer sets another value.
- **REQ-02 — Used today:** The API shall compute used today as the payments the customer sent plus the payment requests the customer accepted in the current UTC calendar day.
- **REQ-03 — Within the limit:** WHEN a payment attempt keeps used today at or below the limit, the API shall complete the payment attempt with today's balances, notification and transaction-list entry.
- **REQ-04 — Refuse above the limit:** IF a payment attempt takes used today above the limit, THEN the API shall refuse the payment attempt.
- **REQ-35 — Amount above zero:** IF a payment attempt has an amount that is not above zero, THEN the API shall reject the payment attempt.
- **REQ-05 — One at a time:** The API shall evaluate the payment attempts of one customer one at a time.

**What a refusal does**

- **REQ-06 — Refusal content:** IF the API refuses a payment attempt because of the limit, THEN the API shall return the limit, used today and available today.
- **REQ-07 — Refusal code:** IF the API refuses a payment attempt because of the limit, THEN the API shall return an error code that no other refusal uses.
- **REQ-08 — No balance change:** IF the API refuses a payment attempt because of the limit, THEN the API shall change no balance.
- **REQ-09 — No notification:** IF the API refuses a payment attempt because of the limit, THEN the API shall create no notification.
- **REQ-10 — No history entry:** IF the API refuses a payment attempt because of the limit, THEN the API shall add no entry to the transaction list.
- **REQ-11 — Request stays pending:** IF the API refuses an acceptance of a payment request because of the limit, THEN the API shall keep the payment request pending.
- **REQ-12 — Refusal message:** WHEN the app receives a refusal by the limit, the app shall show the limit, used today and available today.
- **REQ-29 — No false confirmation:** IF the app receives a refusal by the limit, THEN the app shall not show the payment confirmation.
- **REQ-36 — Rejected amount message:** IF the API rejects a payment attempt because of its amount, THEN the app shall show that the amount is not valid.
- **REQ-13 — Shortcut:** WHEN the app shows a refusal by the limit, the app shall show a link to the limit section on My Account.

**Seeing and changing the limit**

- **REQ-14 — Limit section:** The app shall show the limit, used today and available today in the limit section on My Account.
- **REQ-15 — Own limit only:** The API shall let a customer read and change only that customer's own limit.
- **REQ-34 — Available never negative:** IF used today exceeds the limit, THEN the app shall show available today as $0.
- **REQ-30 — Another customer's limit:** IF a customer submits a read or a change of another customer's limit, THEN the API shall refuse the request.
- **REQ-31 — Limit field:** The app shall offer a field in the limit section where the customer submits a new limit value.
- **REQ-16 — Valid values:** The API shall accept as a limit only a whole-dollar value from $0 to $10,000.
- **REQ-17 — Invalid value:** IF the customer submits a value that is not valid, THEN the API shall reject the change.
- **REQ-32 — Invalid value message:** IF the API rejects a limit change, THEN the app shall show that the value is not valid.
- **REQ-18 — Same value:** IF the customer submits a value equal to the current limit, THEN the API shall make no change.
- **REQ-19 — Lower at once:** WHEN the customer submits a value below the current limit, the API shall set the limit to the value at once.
- **REQ-20 — Lowering cancels the increase:** WHILE a pending increase exists, WHEN the customer lowers the limit, the API shall discard the pending increase.

**Raising the limit**

- **REQ-21 — Pending increase:** WHILE no pending increase exists, WHEN the customer submits a value above the current limit, the API shall store the value as a pending increase.
- **REQ-22 — Wait holds:** WHILE the 24-hour wait has not ended, the API shall enforce the current limit.
- **REQ-23 — Increase applies:** WHEN the 24-hour wait ends, the API shall apply the pending increase as the limit without customer action.
- **REQ-24 — New request replaces:** WHILE a pending increase exists, WHEN the customer submits a value above the limit, the API shall replace the pending increase and its 24-hour wait.
- **REQ-25 — Cancel:** WHEN the customer cancels a pending increase, the API shall discard the pending increase.
- **REQ-26 — Show the pending increase:** WHILE a pending increase exists, the app shall show the current limit, the pending increase, and the date and time the pending increase applies.
- **REQ-33 — Cancel option:** WHILE a pending increase exists, the app shall offer an option to cancel the pending increase.

**Measuring KR-1**

- **REQ-27 (KR-1) — Record every attempt:** The API shall write one record for every payment attempt, with the outcome of the payment attempt.
- **REQ-28 (KR-1) — Record the refusal code:** IF the API refuses a payment attempt because of the limit, THEN the API shall write the error code of REQ-07 in the record.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | A payment above the limit is stopped, and the customer knows why | REQ-01 to REQ-10, REQ-12, REQ-27, REQ-28, REQ-29, REQ-35, REQ-36 | INV-1, INV-2 (payments), INV-3, INV-4 | KR-1 |
| **S2** | Accepting a payment request respects the limit | REQ-11 | INV-2 (payment requests) | KR-1 |
| **S3** | See and lower the limit on My Account | REQ-13 to REQ-19, REQ-30, REQ-31, REQ-32, REQ-34 | — | — |
| **S4** | Ask for a higher limit and wait 24 hours | REQ-20 to REQ-26, REQ-33 | INV-5 | — |

S2 verifies REQ-02, REQ-04, REQ-06 to REQ-10, REQ-12, REQ-27, REQ-28, REQ-29 and REQ-35 again, for acceptances of payment requests. S3 is bound by INV-5 as a limit: it never applies an increase at once.

## Done when

- A payment or an acceptance of a payment request that takes used today above the limit is refused with the limit, used today and available today, and no balance, notification or transaction-list entry changes (INV-1 to INV-4).
- A payment attempt that keeps used today at or below the limit completes exactly as before this epic.
- On My Account the customer sees the limit, used today and available today, and a lower limit applies at once.
- A higher limit applies 24 hours after the customer asks for it and not before, and the customer can cancel it (INV-5).
- The API's records hold one record per payment attempt, and a refusal by the limit carries its own error code, so KR-1 can be computed outside the app.

## Boundaries

- Non-goal: a lower night-time limit, trusted recipients, a PIN or password to authorise an increase, a per-transaction limit, scam warnings and behaviour-based risk analysis.
- Non-goal: authorisation of the payment-request path (OQ-1). The limit covers acceptances only; another kind of update to a payment request can still move money outside the limit.
- Non-goal: the calculation of KR-1, any dashboard, and the choice of who reads it. This epic delivers the records only.
- Non-goal: telling the customer, outside the session, that an increase was requested (OQ-2).

## References

- prd — _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md, sections Journeys and flows; Rules, edge cases and failure modes; Chunky story slice map
- brief — _bmad-output/epic-personal-transfer-limit/brief-personal-transfer-limit/brief-personal-transfer-limit.md
- research — _bmad-output/epic-personal-transfer-limit/research-transaction-fraud-prevention-mechanisms/research-transaction-fraud-prevention-mechanisms.md

## Notes

- Decision: 2026-12-13 — KR-1 has one band only (fewer than 5%), by decision of the product owner in the Epic PRD.
- Decision: 2026-12-13 — A refusal by the limit appears in no transaction list; it is kept only in a record (Epic PRD, INV-4).
- Decision: 2026-12-13 — The story split is the Epic PRD's story map, unchanged: four stories, built in the order 1, 2, 3, 4.
- Decision: 2026-12-13 — Story 3 waits for stories 1 and 2: it adds the link to the refusal message that both show.
- Decision: 2026-12-13 — REQ-36 is new, by decision of the product owner after the Epic PRD closed: when the API rejects an amount, the app handles the error and shows a friendly message. The Epic PRD does not hold REQ-36 yet.
- Decision: 2026-12-13 — A value equal to the current limit (REQ-18) is a success in the app; nothing changes.
- Decision: 2026-12-13 — Until story 4 is built, a value above the current limit is rejected and the app shows that the value is not valid. The product owner accepts this interim message.
- Decision: 2026-12-13 — The app shows the date and time a pending increase applies in the customer's local time.
- Decision: 2026-12-13 — Used today is read from the transaction table, which holds what completed. The records of payment attempts serve only to measure KR-1.
- Decision: 2026-12-13 — Every acceptance of a payment request that reaches the API passes the same limit check, a repeated acceptance included. An accepted payment request counts once in used today. The double debit is a defect of the current app and stays with OQ-1.
- Assumption: The key result keeps its PRD id `KR-1`. The ticket tooling traces only ids of the form `OKR-N`, so KR-1 coverage is checked by hand in the Story Coverage Matrix.
- Assumption: Where the API keeps its records of payment attempts is the builder's choice, as long as no screen and no transaction-list endpoint of the app returns them.
- Open question: OQ-1 — Payment-request authorisation. The API debits the receiver of a payment request on any update, without checking the caller or the kind of update. Outside this epic. Owner: the product owner, to open a separate ticket. Blocks no REQ here.
- Open question: OQ-2 — Should the customer be told, outside the session, when an increase is requested? Owner: the product owner. Needed before a second version. Blocks no REQ here.
- Open question: OQ-3 — Who reads the refusal rate, how often, what happens above 5%, and does an attempt rejected as invalid count as a payment attempt? Owner: the product owner. Needed before launch to real customers. Blocks no REQ here.
