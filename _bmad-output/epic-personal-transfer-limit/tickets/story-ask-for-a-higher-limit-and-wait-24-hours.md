---
id: 4
type: story
title: "Ask for a higher limit and wait 24 hours"
parent: epic-personal-transfer-limit
covers: [REQ-20, REQ-21, REQ-22, REQ-23, REQ-24, REQ-25, REQ-26, REQ-33]
invariants: [INV-5]
context: [_bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md]
after: [3]
refined: true
hitl: false
risk: medium
---

# Ask for a higher limit and wait 24 hours

## Description

In the limit section that story 3 builds, the customer asks for a higher limit, sees when it applies, and can cancel it. The increase applies by itself after the 24-hour wait and not before.

## Requirements

- **REQ-21 — Pending increase:** WHILE no pending increase exists, WHEN the customer submits a value above the current limit, the API shall store the value as a pending increase.
- **REQ-22 — Wait holds:** WHILE the 24-hour wait has not ended, the API shall enforce the current limit.
- **REQ-23 — Increase applies:** WHEN the 24-hour wait ends, the API shall apply the pending increase as the limit without customer action.
- **REQ-24 — New request replaces:** WHILE a pending increase exists, WHEN the customer submits a value above the limit, the API shall replace the pending increase and its 24-hour wait.
- **REQ-25 — Cancel:** WHEN the customer cancels a pending increase, the API shall discard the pending increase.
- **REQ-20 — Lowering cancels the increase:** WHILE a pending increase exists, WHEN the customer lowers the limit, the API shall discard the pending increase.
- **REQ-26 — Show the pending increase:** WHILE a pending increase exists, the app shall show the current limit, the pending increase, and the date and time the pending increase applies.
- **REQ-33 — Cancel option:** WHILE a pending increase exists, the app shall offer an option to cancel the pending increase.

## Invariants & Boundaries

- Binding invariant: `INV-5` (Slow increase)
- From this story on, the API no longer rejects a valid value above the current limit: it stores the value as a pending increase.
- Must not change: lowering the limit at once, the same-value rule (REQ-18) and the valid values (REQ-16), all from story 3.
- Must not add: a notice to the customer, outside the session, that an increase was requested. That is OQ-2 in the epic.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-21 | On Monday at 14:00 UTC Ana, with the $1,000 limit, submits $2,000 | The API stores a pending increase of $2,000. The limit is still $1,000 | Automated API test with a controlled clock |
| REQ-26, REQ-33 | Ana opens the limit section after that | It shows limit $1,000, pending increase $2,000, the date and time it applies (Tuesday 14:00 UTC, shown in the customer's local time), and an option to cancel | UI test |
| REQ-22, INV-5 | On Monday at 20:00 UTC Ana, with $0 used, tries to pay $1,500 | The API refuses the payment against the $1,000 limit | Automated API test with a controlled clock |
| INV-5, edge | On Tuesday at 13:59 UTC Ana tries to pay $1,500 | The API refuses the payment | Automated API test with a controlled clock |
| REQ-23 | On Tuesday at 14:01 UTC, with $0 used and no action from Ana, she pays $1,500 | The payment completes. The limit section shows limit $2,000 and no pending increase | Automated API test with a controlled clock, and UI test |
| REQ-24 | With the increase to $2,000 pending since Monday 14:00, Ana submits $3,000 on Monday at 18:00 | The pending increase is $3,000 and applies on Tuesday at 18:00. On Tuesday at 14:01 the limit is still $1,000 | Automated API test with a controlled clock |
| REQ-25 | Ana cancels the pending increase on Monday | No pending increase exists. On Tuesday at 14:01 the limit is still $1,000 | Automated API test with a controlled clock, and UI test |
| REQ-20 | With the increase to $2,000 pending, Ana submits $500 | The limit is $500 at once. No pending increase exists. On Tuesday at 14:01 the limit is still $500 | Automated API test with a controlled clock |
| REQ-30 (increase) | Ana, signed in, asks for an increase of Bruno's limit, then cancels Bruno's pending increase | The API refuses both. Bruno's limit and pending increase are unchanged | Automated API test |
| REQ-18 with a pending increase | With the increase to $2,000 pending, Ana submits $1,000 | Nothing changes. The pending increase stays, with the same date and time | Automated API test |
| REQ-16, upper edge | Ana submits $10,000, then $10,001 | $10,000 becomes the pending increase. $10,001 is rejected and the pending increase stays $10,000 | Automated API test |

Verify: A customer with the $1,000 limit asks for $2,000: the limit section shows limit $1,000 and a pending increase of $2,000 with its date and time. A payment of $1,500 is refused before the 24 hours end and completes after them; a cancelled increase never applies.

## References

- parent — _bmad-output/epic-personal-transfer-limit/epic-personal-transfer-limit.md, section Requirements
- prd — _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md, journey UJ-4; Rules, edge cases and failure modes, cases 7 to 10; the state diagram

## Notes

- Assumption: No UX design exists for this epic. The builder shows the pending increase and the cancel option with the app's existing components.
- Risk is medium because a wrong build applies an increase before the 24-hour wait ends, which removes the protection of the epic.
- Decision: 2026-12-13 — The app shows the date and time the increase applies in the customer's local time. Product owner's call.
- Assumption: The tests move the clock. Nobody waits 24 hours to verify this story.
