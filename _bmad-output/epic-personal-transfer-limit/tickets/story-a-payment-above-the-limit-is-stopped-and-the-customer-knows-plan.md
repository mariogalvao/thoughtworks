---
title: 'A payment above the limit is stopped, and the customer knows why'
type: feature
ticket: '1'
created: '2026-12-13'
status: built
baseline_revision: 'd5c6d1fe98ae3baa3e43cc98c288777b2c446181'
route: 'full'
route_source: 'auto'
risk: 'high'
review: 'quick'
review_source: 'pinned'
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/epic-personal-transfer-limit/prd-epic-personal-transfer-limit/prd-epic-personal-transfer-limit.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-12, REQ-27, REQ-28, REQ-29, REQ-35, REQ-36, INV-1, INV-2, INV-3, INV-4, KR-1

**Problem:** A signed-in customer can send any amount in one payment, and the app shows "Transaction Submitted!" before the API answers. There is no ceiling on the loss and no record of payment attempts.

**Approach:** The API refuses a payment that takes used today above a $1,000 daily limit, moves nothing, and writes one record per payment attempt. The app waits for the API's answer and shows the limit, used today and available today on a refusal, or that the amount is not valid on a rejection.

## Boundaries & Constraints

**Always:** INV-1 (Daily ceiling). INV-2 (Every path that sends money; payments only here). INV-3 (Refusal moves no money). INV-4 (Refusal is private). The day is the UTC calendar day. A payment that completes behaves exactly as before, confirmation included.

**Never:** Apply the limit to accepting or rejecting a payment request (story 2). Change how a payment request is created. Add a link from the refusal message to My Account, or let the customer change the limit (story 3). Return the records from any app screen or transaction-list endpoint. Block a zero or negative amount in the form before the API answers (REQ-36 is about the API's rejection).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-01 | Default limit | Seed customer, and a customer created after the build, each tries to pay $1,500 | Refusal returns limit $1,000 | Refusal |
| REQ-02 | Used today | Sent $500 at 23:59 UTC yesterday, $200 at 00:01 UTC today; received $400 and created a $300 request today; tries $900 | Refused with used today $200 | Refusal |
| REQ-03 | Within the limit | Used $200, pays $300 | Completes; balances, notification and list entry as before | No error expected |
| REQ-03 | Exactly at the limit | Used $800, pays $200 | Completes; $1 more is refused with used today $1,000 | No error expected |
| REQ-04, INV-1 | Above the limit | Used $800, pays $300; or used $0, pays $1,500 | Refused | Refusal |
| REQ-35 | Amount not above zero | Pays $0, then -$50 | Both rejected; no balance change; used today stays $0 | Validation error, distinct from the refusal |
| REQ-05 | Two at once | Used $0; two payments of $600 together | One completes; the other is refused with used today $600 | Refusal |
| REQ-06, REQ-07 | Refusal content and code | The $300 refusal with $800 used | Limit $1,000, used $800, available $200, and a code no other error carries | Refusal |
| REQ-08, REQ-09, REQ-10, INV-3, INV-4 | Refusal leaves no trace | State before and after a refusal | Same balances, no bank transfer, no notification, no entry in personal, contacts or public lists | Refusal |
| REQ-12, REQ-29 | App on refusal | In the app, used $800, submits $300 | Shows limit, used today, available today; no "Transaction Submitted!", no Complete step | Message stays on the payment step |
| REQ-36 | App on rejected amount | In the app, submits $0, then -$50 | Shows that the amount is not valid; no "Transaction Submitted!", no Complete step | Message stays on the payment step |
| REQ-27, REQ-28, KR-1 | Records | One completed payment, one refused by the limit | Two records: completed, and refused with the REQ-07 code | No error expected |

</frozen-after-approval>

## Code Map

- `backend/database.ts` -- `createTransaction` (line ~524) is the only API path that sends a payment; it saves the transaction, then debits, credits and notifies. The check goes before `saveTransaction`. Amounts are stored in cents (`amount * 100`). lowdb `FileSync` writes are synchronous, so check-then-write in one function already gives REQ-05. `seedDatabase` replaces the whole state, so a new table may be missing: read it with a fallback.
- `backend/transaction-routes.ts` -- `POST /transactions` calls `createTransaction` and always answers 200. It must turn a refusal into an error response.
- `backend/validators.ts` -- `isTransactionPayloadValidator`: `amount` is `isNumeric().toInt()`, so 0 and negatives pass today. `validateMiddleware` answers 422 with `errors`.
- `src/models/db-schema.ts`, `backend/database.ts` (`TDatabase`) -- table types; add the records table.
- `src/machines/createTransactionMachine.ts` -- `CREATE` jumps to `stepThree` at once while a child machine posts; nothing waits for the answer. `stepTwo` entry `setSenderAndReceiver` reads the event, so re-entering it from an error would wipe both users.
- `src/components/TransactionCreateStepTwo.tsx` -- shows the success snackbar in `onSubmit`, before the API answers.
- `src/containers/TransactionCreateContainer.tsx` -- renders the steps from machine state and owns `showSnackbar`.
- `src/__tests__/transactions.test.ts` -- calls `createTransaction` directly with `getFakeAmount()` ($1,000 to $50,000) and, near line 229, with `sender.balance + x`; these exceed the limit.
- `cypress/tests/api/api-transactions.spec.ts` -- "creates a new payment" uses a random amount that can be $0.
- `cypress/tests/ui/new-transaction.spec.ts` -- expects "Transaction Submitted!" after `@createTransaction`; still valid when the message follows the answer.
- Do not change: `updateTransactionById`, the seed files, `backend/testdata-routes.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `src/models/payment-attempt.ts`, `src/models/index.ts`, `src/models/db-schema.ts` -- add the `PaymentAttempt` type (id, userId, kind, amount in cents, outcome `completed` or `refused`, errorCode, transactionId, createdAt) and the `paymentattempts` table -- REQ-27
- [x] `backend/database.ts` -- add the default limit, `getUsedToday(userId)` (completed payments the customer sent in the current UTC day, read from the transaction table), the record writer, and a typed `DailyLimitExceededError`; in `createTransaction`, for payments, reject an amount not above zero, refuse above the limit before anything is saved, and write one record per attempt -- REQ-01 to REQ-10, REQ-27, REQ-28, REQ-35
- [x] `backend/validators.ts`, `backend/transaction-routes.ts` -- reject a payment amount not above zero with the usual 422; answer a refusal with 403 and `{ code: "DAILY_LIMIT_EXCEEDED", limit, usedToday, availableToday }` -- REQ-06, REQ-07, REQ-35
- [x] `src/__tests__/transactions.test.ts`, `src/__tests__/transfer-limit.test.ts` -- keep existing payment tests green by changing only amounts (and the sender's starting balance in the bank-withdrawal test); add data-layer tests for every API row of the matrix, with a fake clock for the UTC rows -- proves the matrix
- [x] `src/machines/createTransactionMachine.ts` -- add a `creating` state that invokes the POST; go to `stepThree` only on success; on failure return to the payment step keeping both users and store the refusal or the rejection -- REQ-29, REQ-36
- [x] `src/containers/TransactionCreateContainer.tsx`, `src/components/TransactionCreateStepTwo.tsx` -- show "Transaction Submitted!" only after success; on the payment step show the refusal (limit, used today, available today) or the not-valid message, and let the customer submit again -- REQ-12, REQ-29, REQ-36
- [x] `cypress/tests/api/api-transactions.spec.ts`, `cypress/tests/ui/new-transaction.spec.ts` -- pin the random payment amount to $1–$999; add API tests for the 403 body and the 422; add UI tests for the refusal and for the rejected amount -- REQ-06, REQ-07, REQ-12, REQ-29, REQ-36

**Acceptance Criteria:**
- REQ-07: IF the API refuses a payment because of the limit, THEN the API shall return a code that neither the 422 validation error nor the 401 carries.
- REQ-10: IF the API refuses a payment because of the limit, THEN the transaction table shall hold no new row.
- KR-1: The records shall let a reader count refusals by the limit and all payment attempts without reading the transaction table.
- The existing unit tests and the existing API and UI tests for transactions shall pass.

## Implementation Notes

- `setSenderAndReceiver` moved from the entry of `stepTwo` to the `SET_USERS` transition, so returning from `creating` to `stepTwo` keeps both users. The child `transactionDataMachine` is gone; `creating` invokes the POST directly.
- The container keeps the payment step on screen while the machine is in `creating` and shows "Transaction Submitted!" from the machine's `onDone` action.
- A 422 whose `errors` name `amount` shows the not-valid message. Any other failure (network, 500) shows a generic "not submitted" message on the payment step; this third message is not in the matrix.
- `createTransaction` also throws `InvalidPaymentAmountError` for a payment amount not above zero, so a caller that skips the validator cannot send it; the route maps it to the same 422 shape.
- `TDatabase.paymentattempts` is optional because the seed and the seed generator do not have the table.
- The two bank-withdrawal unit tests were already `it.skip` and are left exactly as they were; they would exceed the limit if enabled.
- `DbSchema.paymentattempts` is optional too, to agree with `TDatabase`.

## Plan Change Log

## Review Triage Log

**Pass 1 — quick lens, 2026-12-13.** Verdicts: high 0, medium 0, low 5, false 2, maybe-false 1.

| # | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| 1 | A payment of $0.50 is rejected with "Enter an amount above zero" | low | patch | `toInt()` runs before the new check, so 0.50 becomes 0. The truncation predates this change; the false message was new. Message is now "The amount is not valid." |
| 2 | An amount not above zero writes no record (REQ-27) | false | rejected | The intent excludes it: the story checks no record for a rejected attempt and leaves the question to OQ-3. |
| 3 | No record when a step after the check throws, such as an unknown receiver | maybe-false | defer | Not run. The receiver is not validated today, before this change. Would be medium if true: the sender is debited and the amount is not counted. Settle by posting a payment to an unknown `receiverId`. |
| 4 | The REQ-05 test ran two payments in sequence under a name that claimed concurrency | low | patch | `pay()` is synchronous. Test renamed and commented to state what it proves: check and write cannot interleave. |
| 5 | `DbSchema.paymentattempts` required, `TDatabase.paymentattempts` optional | low | patch | The table is absent after every seed. Optional in both now. |
| 6 | A skipped bank-withdrawal test was edited beyond amounts | low | patch | Restored to the baseline; the file's diff is now two amount changes. |
| 7 | The 403 API test did not assert the absence of a notification | low | patch | The test now compares the receiver's notification count before and after. Records are read only in the unit tests; accepted. |
| 8 | `data/database.json` changed in the working tree | false | rejected | Runtime data rewritten by the dev server and the tests; never part of the commit. |

After the patches: `yarn types`, `yarn lint`, `yarn test:unit:ci` (59 passed, 10 skipped as before) and four Cypress specs (38 of 38) pass.

## Design Notes

- **Used today comes from the transaction table**, which holds the final state of what completed (product owner, 2026-12-13). The records are written only to measure KR-1 and are never read by the limit check. Story 2 adds accepted payment requests to the same sum.
- **The check lives in `createTransaction`, not in the route**, so no caller can send a payment around it (INV-2). The price is the handful of existing unit tests that pay more than $1,000.
- **Records live in the `paymentattempts` table of the same JSON database.** No endpoint lists it: `GET /testData/:entity` only accepts the eight existing names.
- **A rejected amount (REQ-35) writes no record.** Whether it should is OQ-3 in the epic; the story checks neither way.
- **403 for the refusal, 422 for the rejected amount.** The app tells them apart by status and by `code`.
- Amounts in the refusal are in cents, like `transaction.amount`; the app formats them with `formatAmount`.

## Verification

Environment: prefix every shell with `export PATH=/opt/homebrew/opt/node@22/bin:$PATH`. A dev server is already running on :3000 (app) and :3001 (API) and reloads on change; use it for the Cypress commands and do not stop it or start another.

**Commands:**
- `yarn types` -- expected: no errors
- `yarn lint` -- expected: no errors
- `yarn test:unit:ci` -- expected: all pass, the new `transfer-limit.test.ts` included
- `yarn cypress:run --spec 'cypress/tests/api/api-transactions.spec.ts'` -- expected: all pass (app running)
- `yarn cypress:run --spec 'cypress/tests/ui/new-transaction.spec.ts'` -- expected: all pass (app running)

**Manual checks (if no CLI):**
- In the app, pay $800 and then $300 to a contact: the payment step shows limit $1,000.00, used today $800.00 and available today $200.00, and the Complete step does not appear.
