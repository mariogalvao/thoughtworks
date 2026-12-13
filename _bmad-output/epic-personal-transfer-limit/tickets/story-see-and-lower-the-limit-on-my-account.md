---
id: 3
type: story
title: "See and lower the limit on My Account"
parent: epic-personal-transfer-limit
covers: [REQ-13, REQ-14, REQ-15, REQ-16, REQ-17, REQ-18, REQ-19, REQ-30, REQ-31, REQ-32, REQ-34]
invariants: [INV-5]
context: [_bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md]
after: [1, 2]
refined: true
hitl: false
risk: medium
---

# See and lower the limit on My Account

## Description

The customer sees the limit, used today and available today in a limit section on My Account, and lowers the limit at once. The refusal message that stories 1 and 2 show gains a link to this section.

## Requirements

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
- **REQ-13 — Shortcut:** WHEN the app shows a refusal by the limit, the app shall show a link to the limit section on My Account.

## Invariants & Boundaries

- Binding invariant from the epic, as a limit on this story: `INV-5` (Slow increase). Until story 4 is built, the API rejects a value above the current limit. This story never applies an increase at once.
- Must not change: what stories 1 and 2 built, apart from the link that REQ-13 adds to the refusal message.
- Must not change: the other fields on My Account.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-14 | Ana has the $1,000 limit and has used $800 today. She opens My Account | The limit section shows limit $1,000, used today $800 and available today $200 | UI test |
| REQ-31, REQ-19 | Ana submits $300 in the field of the limit section. She has used $0 today | The limit section shows limit $300 at once. A payment of $400 is then refused with limit $300 | UI test and automated API test |
| REQ-34 | Ana has used $800 today and lowers her limit to $300 | The limit section shows available today $0. A payment of $10 is then refused and the refusal message shows available today $0 | UI test and automated API test |
| REQ-16, edge | Ana submits $0 | The limit is $0. Every payment attempt is refused | Automated API test |
| REQ-17, REQ-32 | Ana submits -1, then 12.50, then "abc", then 10001 | The API rejects each change. The limit stays $1,000. The app shows that the value is not valid | Automated API test and UI test |
| INV-5 before story 4 | Ana has the $1,000 limit and submits $2,000 | The API rejects the change. The app shows that the value is not valid. The limit stays $1,000. No increase is stored | Automated API test |
| REQ-18 | Ana has the $1,000 limit and submits $1,000 | The API answers with success and the app shows success. The limit stays $1,000. The case with a pending increase is proven in story 4 | Automated API test |
| REQ-15 | Ana reads her own limit and lowers it | Both succeed | Automated API test |
| REQ-30 | Ana, signed in, submits a read and then a change of Bruno's limit. She also reads the customer list, the customer search and Bruno's profile, and submits an update of Bruno's profile that carries a limit | The API refuses the read and the change. No answer holds Bruno's limit. Bruno's limit is unchanged | Automated API test |
| REQ-13 | Ana has used $800 today and submits a payment of $300 in the app | The refusal message shows a link. The link opens the limit section on My Account | UI test |
| REQ-13 (acceptance) | Ana accepts a payment request above what is available | The refusal message shows the same link | UI test |

Verify: On My Account a customer with the $1,000 limit submits $300: the limit section shows $300 at once and a payment of $400 is refused with the new limit. A value above the current limit, a fraction and another customer's limit are each rejected.

## References

- parent — _bmad-output/epic-personal-transfer-limit/epic-personal-transfer-limit.md, section Requirements
- prd — _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md, journey UJ-3; Rules, edge cases and failure modes, cases 5 to 7, 15 and 17; Notes for slicing

## Notes

- Assumption: No UX design exists for this epic. The builder places the limit section on My Account with the app's existing components.
- Risk is medium because a wrong build lets one customer read or change another customer's limit, or applies an increase at once.
- Decision: 2026-12-13 — A value equal to the current limit (REQ-18) is a success in the app; nothing changes. Product owner's call.
- Decision: 2026-12-13 — Until story 4 is built, a value above the current limit is rejected and the app shows that the value is not valid (REQ-32). The product owner accepts this interim message.
- Assumption: The API lets a signed-in customer change another customer's profile today. This story does not fix that for other fields; it makes sure the limit cannot be read or changed that way (REQ-30).
