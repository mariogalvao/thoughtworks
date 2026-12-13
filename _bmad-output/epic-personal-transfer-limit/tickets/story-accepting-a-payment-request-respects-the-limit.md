---
id: 2
type: story
title: "Accepting a payment request respects the limit"
parent: epic-personal-transfer-limit
covers: [REQ-11]
okrs: [KR-1]
invariants: [INV-1, INV-2, INV-3, INV-4]
context: [_bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Accepting a payment request respects the limit

## Description

The daily ceiling also holds when the customer accepts a payment request. This story reuses the limit check, the refusal and the records that story 1 builds, and a refused payment request stays pending.

## Requirements

- **REQ-11 — Request stays pending:** IF the API refuses an acceptance of a payment request because of the limit, THEN the API shall keep the payment request pending.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Daily ceiling), `INV-2` (Every path that sends money; payment requests in this story), `INV-3` (Refusal moves no money), `INV-4` (Refusal is private)
- Verified again here, for acceptances: REQ-02, REQ-04, REQ-06 to REQ-10, REQ-12, REQ-27, REQ-28 and REQ-29. Story 1 owns them.
- The limit checked is that of the customer the payment request was sent to, who is the one debited, not that of the customer who created it.
- Must not change: rejecting a payment request, and any other update that is not an acceptance. That path is OQ-1 in the epic and is outside this epic.
- Must not change: what story 1 built for payments.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-04 (acceptance) | Ana has used $900 today. Bruno sent her a payment request for $250. Ana accepts it | The API refuses the acceptance | Automated API test |
| REQ-06, REQ-07 (acceptance) | The same refusal | The response holds limit $1,000, used today $900, available today $100 and the error code of REQ-07 | Automated API test |
| REQ-11 | The payment request after the refusal | The payment request is still pending. Ana can accept it again | Automated API test |
| REQ-08, INV-3 (acceptance) | Balances of Ana and of Bruno before and after the refusal | Both balances are unchanged | Automated API test |
| REQ-09, INV-4 (acceptance) | Bruno's notifications before and after the refusal | No new notification | Automated API test |
| REQ-10, INV-4 (acceptance) | The transaction lists before and after the refusal | No new entry. The payment request shows as it did before | Automated API test |
| REQ-02 (acceptance) | Ana has used $900 today and accepts a payment request for $100 that Bruno created yesterday. She then tries to pay $1 | The acceptance completes and counts today. Used today is $1,000 and the $1 payment is refused | Automated API test |
| REQ-02, requester | Bruno's used today after Ana accepts his payment request for $100 | Unchanged: Bruno, with $0 sent today, then pays $1,000 and the payment completes. The amount counts for Ana only | Automated API test |
| REQ-27, REQ-28 (KR-1, acceptance) | One completed acceptance and one acceptance refused by the limit | Two new records: one with outcome completed, one with outcome refused and the error code of REQ-07 | Automated API test |
| REQ-12, REQ-29 (acceptance) | In the app, Ana has used $900 today and accepts the payment request for $250 | The app shows limit $1,000, used today $900 and available today $100. The payment request still offers the option to accept, does not show as accepted, and Ana's balance on screen is unchanged | UI test |
| REQ-35 (acceptance) | Ana accepts a payment request whose amount is $0, then one of -$50 | The API rejects both. No balance changes. Used today does not go down: a payment of $1,001 is then refused with the same used today as before | Automated API test |
| INV-1, INV-2 (repeated acceptance) | Ana has used $0 today. She accepts Bruno's payment request for $600. The same acceptance is then submitted again | The first acceptance completes. The second is refused with limit $1,000, used today $600 and available today $400, and no balance changes | Automated API test |
| REQ-02 (repeated acceptance) | Ana has used $0 today. She accepts Bruno's payment request for $400. The same acceptance is then submitted again. She then tries to pay $300 | Both acceptances pass the limit check and count: the payment is refused with used today $800 | Automated API test |
| Must not change | Ana has used $1,000 today and rejects a payment request | The rejection behaves exactly as before this story, defect included: the API still debits Ana (OQ-1) | Automated API test |

Verify: Signed in as a customer who has sent $900 today, accept a payment request for $250: the app shows limit $1,000, used today $900 and available today $100, the payment request stays pending, and the requester sees nothing.

## References

- parent — _bmad-output/epic-personal-transfer-limit/epic-personal-transfer-limit.md, section Requirements
- prd — _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md, journey UJ-5; Rules, edge cases and failure modes, case 1; Open questions, OQ-1

## Notes

- Assumption: No UX design exists for this epic. The builder places the refusal message on the payment-request screen with the app's existing components.
- Risk is medium because the story reuses the check of story 1 on one more path; a wrong build leaves acceptances outside the limit.
- Decision: 2026-12-13 — Every acceptance passes the same limit check, a repeated acceptance of the same payment request included, and each one that completes counts in used today. The double debit itself stays with OQ-1. Product owner's call.
- Assumption: The API does not store today the moment a payment request is accepted. Storing it, so that REQ-02 can count the acceptance on its day, is part of this story.
