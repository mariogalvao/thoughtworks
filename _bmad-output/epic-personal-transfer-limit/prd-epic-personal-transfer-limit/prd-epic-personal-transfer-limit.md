---
title: "Epic PRD: Personal Transfer Limit"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-13"
updated: "2026-12-13"
sources:
  - ../brief-personal-transfer-limit/brief-personal-transfer-limit.md
  - ../research-transaction-fraud-prevention-mechanisms/research-transaction-fraud-prevention-mechanisms.md
  - the app's current behaviour (backend/database.ts, backend/transaction-routes.ts)
---

# Epic PRD: Personal Transfer Limit

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context

This epic has no parent PRD. It builds on the [product brief](../brief-personal-transfer-limit/brief-personal-transfer-limit.md), which holds the reasoning and the evidence.

**Problem and who has it.** A signed-in customer can send any amount, to anyone, in one payment. The balance is not a ceiling: when a payment exceeds the balance, the app draws the difference from the customer's bank account (from the app's current behaviour). The customer who is deceived, or whose unlocked phone is taken, has no bound on the loss. The institution's risk and compliance team cannot state a loss ceiling per customer.

**Objective.** Give every customer a daily limit on the total they can send, enforced by the API, that is quick to lower and slow to raise.

**Key result.**

| Key result | Target | How production measures it |
|---|---|---|
| **KR-1 — Refusal rate** | Fewer than 5% of payment attempts are refused by the limit, per month | Outside the app, from the API's records: refusals by the limit ÷ payment attempts |

One band only, by decision of the product owner. No fraud-reduction target is set; the brief explains why.

**Out for this epic.**

- A lower night-time limit, trusted recipients, a PIN or password to authorise an increase, a per-transaction limit, scam warnings and behaviour-based risk analysis (all in the brief's "Outside v1").
- Authorisation of the payment-request path. Reading the code shows that the API debits the receiver of a payment request on any update to it, without checking who calls or whether the update accepts or rejects. This is a separate defect; see OQ-1. This epic applies the limit to the acceptance of a payment request. Until OQ-1 is fixed, an update that is not an acceptance can still move money outside the limit, so the daily ceiling (INV-1) holds on that path only for acceptances.
- Building the measurement of KR-1. This epic only makes a refusal by the limit identifiable in the API's records.

**Shared nouns.**

| Noun | Meaning |
|---|---|
| **limit** | The most a customer can send in one calendar day. |
| **used today** | The total the customer has sent in the current calendar day. |
| **available today** | The limit minus used today. |
| **payment** | Money the customer sends to another customer, started by the sender. |
| **payment request** | A request for money that the receiver can accept; accepting sends money. |
| **payment attempt** | A payment or an acceptance of a payment request submitted to the API, whether it completes or is refused. |
| **record** | An entry in the API's log of payment attempts, not visible in the app. Its outcome is completed or refused, with the error code when refused. |
| **transaction list** | The list of transactions the app shows to the customer and to contacts. |
| **pending increase** | A higher limit the customer asked for that does not apply yet. |
| **24-hour wait** | The time between asking for an increase and the increase applying. |

**Systems touched.** The API's payment and payment-request paths, the customer's stored settings, and the My Account screen.

## Invariants

- **INV-1 — Daily ceiling:** The API shall not complete a payment attempt that takes used today above the customer's limit.
- **INV-2 — Every path that sends money:** The API shall apply the limit to every payment and to every acceptance of a payment request.
- **INV-3 — Refusal moves no money:** IF the API refuses a payment attempt because of the limit, THEN the API shall change no balance.
- **INV-4 — Refusal is private:** IF the API refuses a payment attempt because of the limit, THEN the API shall show the refusal to no one but the customer.
- **INV-5 — Slow increase:** The API shall not apply a pending increase before the 24-hour wait ends.

INV-4 means no notification (REQ-09) and no entry in the transaction list (REQ-10). The refusal is kept only in a record, where KR-1 reads it. The transaction list is visible to contacts, and an entry there would expose the customer's limit.

## Journeys and flows

The protagonist in every journey is Ana, a customer with the default limit of $1,000.

**UJ-1 — Ana pays within her limit and notices nothing.**
1. Ana has used $200 today. She sends $300 to a friend.
2. The API completes the payment exactly as it does today. (REQ-01, REQ-02, REQ-03)
3. The app shows the usual confirmation. Nothing about the limit appears.

**UJ-2 — Ana's payment above the limit is stopped, and she knows why.**
1. Ana has used $800 today. She tries to send $300.
2. The API refuses the payment attempt. (REQ-04, REQ-07)
3. The app shows: limit $1,000, used today $800, available today $200, with a shortcut to the limit section on My Account. The app does not show the payment confirmation. (REQ-06, REQ-12, REQ-29; the shortcut, REQ-13, arrives with S3)
4. No balance changes. The recipient sees nothing. Ana's transaction list shows no new entry. (REQ-08, REQ-09, REQ-10)

**UJ-3 — Ana lowers her limit and it applies at once.**
1. On My Account, the limit section shows limit $1,000 and used today. (REQ-14)
2. Ana submits a new limit of $300 in the field of the limit section. The limit section shows limit $300 at once. (REQ-16, REQ-19, REQ-31)
3. Her next payment, of $400, is refused with the UJ-2 message and the new limit. (REQ-04)

**UJ-4 — Ana asks for a higher limit and waits a day.**
1. On Monday at 14:00, Ana asks for a new limit of $2,000. (REQ-21)
2. The limit section shows limit $1,000, pending increase $2,000, taking effect on Tuesday at 14:00, with an option to cancel. (REQ-26, REQ-33)
3. On Monday evening, Ana tries to send $1,500. The API refuses it against the $1,000 limit. (REQ-22)
4. On Tuesday at 14:01, with nothing used yet that day, the limit section shows limit $2,000 and no pending increase. A payment of $1,500 completes. (REQ-23)
5. Alternate: Ana cancels the pending increase on Monday. The limit stays $1,000 and the increase never applies. (REQ-25, REQ-33)

**UJ-5 — Ana cannot accept a payment request above what is available.**
1. Ana has used $900 today. She receives a payment request for $250 and accepts it.
2. The API refuses the acceptance with the UJ-2 message: limit $1,000, used today $900, available today $100. (REQ-02, REQ-04, REQ-06)
3. The payment request stays pending. Ana can accept it the next day, or after her limit changes. The requester sees nothing. (REQ-09, REQ-11)

```mermaid
flowchart TD
  A[Payment attempt: payment or acceptance of a payment request] --> B{used today + amount > limit?}
  B -- no --> C[API completes the payment as today]
  B -- yes --> D[API refuses: no balance change, no notification, no history entry]
  D --> E[App shows limit, used today, available today and a shortcut to the limit section]
  D --> F[API records the refusal with its own error code]
```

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

## Rules, edge cases and failure modes

| # | Case | What the product does | REQ |
|---|---|---|---|
| 1 | What counts toward used today | Completed payments the customer sent and payment requests the customer accepted, counted on the day of acceptance. Money received does not offset it. | REQ-02 |
| 2 | A payment attempt that takes used today exactly to the limit | Completes. Only what exceeds the limit is refused. | REQ-03 |
| 3 | An amount larger than the whole limit | Refused, with the same message. | REQ-04 |
| 4 | When the day turns | At midnight UTC, the same for every customer. Accepted costs: for a customer in Brasília the day turns at 21:00, and up to twice the limit can move across midnight. | REQ-02 |
| 5 | Values accepted for the limit | Whole dollars from $0 to $10,000. Zero blocks all sending. The $10,000 maximum has no data behind it. | REQ-16 |
| 6 | Invalid value: negative, text, fractional, above the maximum | The API rejects the change. The limit does not change. The app says the value is not valid. | REQ-17, REQ-32 |
| 7 | New value equal to the current limit | Nothing changes. A pending increase, if one exists, stays. | REQ-18 |
| 8 | Lowering the limit with a pending increase | The decrease applies at once and discards the pending increase. | REQ-19, REQ-20 |
| 9 | Asking for another increase with one pending | The new request replaces the earlier one. The 24-hour wait restarts. | REQ-24 |
| 10 | End of the 24-hour wait | The increase applies by itself. | REQ-23 |
| 11 | Customers who already exist | All start with the default limit of $1,000. | REQ-01 |
| 12 | Two simultaneous payment attempts that together exceed the limit | The API handles one at a time. The second is refused. | REQ-05 |
| 13 | Identifying the refusal | A refusal by the limit has its own error code. | REQ-07 |
| 14 | Telling the customer when an increase is requested | Outside v1. See OQ-2. | — |
| 15 | A customer tries to read or change another customer's limit | The API refuses. | REQ-15, REQ-30 |
| 17 | The customer lowers the limit below used today | Available today shows $0, never a negative value. Every payment attempt is refused until the day turns. | REQ-34 |
| 18 | A payment attempt with an amount of zero or below | The API rejects it. It does not lower used today. | REQ-35 |
| 16 | A refused payment in the app | The app shows the refusal message and not the payment confirmation. | REQ-12, REQ-29 |

```mermaid
stateDiagram-v2
  [*] --> NoPending: limit L
  NoPending --> NoPending: lower value, applies at once
  NoPending --> Pending: higher value H, 24-hour wait starts
  Pending --> Pending: another higher value, wait restarts
  Pending --> NoPending: customer cancels, limit stays L
  Pending --> NoPending: lower value, applies at once, increase discarded
  Pending --> NoPending: 24-hour wait ends, limit becomes H
```

## Instrumentation

This epic delivers the records only, by decision of the product owner. The calculation of KR-1, any dashboard, and the choice of who reads it and how often are outside this epic.

| What | Where it is read | REQ |
|---|---|---|
| One record per payment attempt, with its outcome | The API's records | REQ-27 (KR-1) |
| The error code of a refusal by the limit, in that record | The API's records | REQ-28 (KR-1) |

KR-1 is the count of records with the refusal code divided by the count of all records, per month.

## Seams

| The other side | What this epic offers it | Who owns it | When it is unavailable |
|---|---|---|---|
| A measurement outside the app, not built here | The API's records of payment attempts (REQ-27, REQ-28) | Not assigned; see OQ-3 | Nothing changes in the app. The limit does not depend on the measurement. |

## Product specifics
<!-- settled out: none of the conditions holds; no model decides what users see, and the app is a sample product with no brand, developer or hardware concerns -->

## Changes to the parent
<!-- settled out: this epic has no parent PRD -->

## Chunky story slice map

| Story | Outcome | Journeys |
|---|---|---|
| **S1 — A payment above the limit is stopped, and the customer knows why** | Every customer has a $1,000 daily ceiling. The API refuses a payment above it, and the app shows the limit, used today and available today. Each payment attempt is recorded. | UJ-1, UJ-2 |
| **S2 — Accepting a payment request respects the limit** | The ceiling also holds when the customer accepts a payment request. A refused request stays pending. | UJ-5 |
| **S3 — See and lower the limit on My Account** | The customer sees the limit, used today and available today, and lowers the limit at once. The refusal message links here. | UJ-3 |
| **S4 — Ask for a higher limit and wait 24 hours** | The customer asks for an increase, sees when it applies, and can cancel it. | UJ-4 |

S1 stands alone: it uses the default limit and needs none of the other stories. It is the first story to build.

**100% REQ coverage matrix**

| Item | Short handle | Story |
|---|---|---|
| REQ-01 | Default limit | S1 |
| REQ-02 | Used today | S1 |
| REQ-03 | Within the limit | S1 |
| REQ-04 | Refuse above the limit | S1 |
| REQ-05 | One at a time | S1 |
| REQ-06 | Refusal content | S1 |
| REQ-07 | Refusal code | S1 |
| REQ-08 | No balance change | S1 |
| REQ-09 | No notification | S1 |
| REQ-10 | No history entry | S1 |
| REQ-11 | Request stays pending | S2 |
| REQ-12 | Refusal message | S1 |
| REQ-13 | Shortcut | S3 |
| REQ-14 | Limit section | S3 |
| REQ-15 | Own limit only | S3 |
| REQ-16 | Valid values | S3 |
| REQ-17 | Invalid value | S3 |
| REQ-18 | Same value | S3 |
| REQ-19 | Lower at once | S3 |
| REQ-20 | Lowering cancels the increase | S4 |
| REQ-21 | Pending increase | S4 |
| REQ-22 | Wait holds | S4 |
| REQ-23 | Increase applies | S4 |
| REQ-24 | New request replaces | S4 |
| REQ-25 | Cancel | S4 |
| REQ-26 | Show the pending increase | S4 |
| REQ-27 (KR-1) | Record every attempt | S1 |
| REQ-28 (KR-1) | Record the refusal code | S1 |
| REQ-29 | No false confirmation | S1 |
| REQ-30 | Another customer's limit | S3 |
| REQ-31 | Limit field | S3 |
| REQ-32 | Invalid value message | S3 |
| REQ-33 | Cancel option | S4 |
| REQ-34 | Available never negative | S3 |
| REQ-35 | Amount above zero | S1 |
| INV-1 | Daily ceiling | S1 |
| INV-2 | Every path that sends money | S1 (payments), S2 (payment requests) |
| INV-3 | Refusal moves no money | S1 |
| INV-4 | Refusal is private | S1 |
| INV-5 | Slow increase | S4 |

Uncovered items: zero.

**Notes for slicing.**

- S1 verifies the refusal requirements (REQ-02, REQ-04, REQ-06 to REQ-10, REQ-27, REQ-28) for payments. S2 verifies the same requirements again for acceptances of payment requests.
- S1 shows the refusal message without the shortcut. The shortcut (REQ-13) arrives with S3, when the limit section exists.
- Until S4 is built, the API rejects a value above the current limit. S3 must not apply an increase at once (INV-5).

## Open questions

- **OQ-1 — Payment-request authorisation:** the API debits the receiver of a payment request on any update, without checking the caller or the kind of update (read from the code, not confirmed by a test). Any update moves money, including a rejection and a repeat update, and a refusal on this path would return the payer's limit to any signed-in caller. Outside this epic by decision of the product owner. Owner: the product owner, to open a separate ticket. Blocks no REQ here.
- **OQ-2 — Notice of an increase request:** should the customer be told, outside the session, when an increase is requested? It is the only defence against an intruder who asks for an increase, given that a PIN for increases is outside v1. Owner: the product owner. Needed before a second version. Blocks no REQ here.
- **OQ-3 — Who measures KR-1:** who reads the refusal rate, how often, and what happens when it exceeds 5%, and does an attempt rejected as invalid count as a payment attempt? Owner: the product owner. Needed before launch to real customers. Blocks no REQ here.
