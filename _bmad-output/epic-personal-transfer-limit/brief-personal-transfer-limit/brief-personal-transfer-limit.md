---
title: "Product Brief: Personal Transfer Limit"
template: brief
label: "Product Brief"
version: 1.4.0
status: final
created: "2026-12-13"
updated: "2026-12-13"
sources:
  - ../research-transaction-fraud-prevention-mechanisms/research-transaction-fraud-prevention-mechanisms.md
  - the app's current behaviour and seed data (data/database-seed.json)
---

# Product Brief: Personal Transfer Limit

## Executive summary

Today a signed-in user of the app can send any amount to anyone, and nothing bounds the loss when a payment should not have happened. The customer feels that first, and the institution next. In the EU and UK data the research read, the larger losses on account-to-account payments come from scams in which the account holder makes the payment themselves, which authentication does not stop.

This brief proposes a personal transfer limit for every customer who pays other people through the app: a daily limit on the total they can send, enforced by the API. A payment that would exceed it is refused with a message giving the limit, the amount used today and the amount available today. Lowering the limit is immediate; raising it takes effect after a 24-hour wait. The limit also applies when accepting a payment request.

A limit bounds the loss whoever starts the payment, puts friction only at the ceiling, and is the control regulators name. Version 1 ships a default of $1,000 per day and a limit section on My Account. Its rules are checkable by automated test: no payment above the limit completes. The business target, fewer than 5% of payment attempts refused by the limit, is tracked after launch, outside the app. The research found no measured effect of limits on their own, so no fraud-reduction figure is promised.

## Problem

Nothing in the app bounds the loss when a payment should not have happened: any amount, to anyone, in one payment (from the app's current behaviour).

The customer feels this first: it is their money that is gone. The institution feels it next, in refunds, complaints and exposure to the regulator. The customer comes first because, for a bank, the customer is the focus of everything: without customers there is no institution.

In the EU and UK data the research read, the larger losses on account-to-account payments come from payments the account holder makes themselves after being deceived, not from account takeover, and authentication does not stop them. Recovery afterwards is weak: Brazil's instant-payment refund scheme recovered 9.3% of contested value in 2025. See [the research report](../research-transaction-fraud-prevention-mechanisms/research-transaction-fraud-prevention-mechanisms.md#fraud-typology-and-control-effectiveness).

## Solution

A personal transfer limit: each user has a limit on the total they can send in a calendar day. The app refuses a payment that would take the user above the limit, and says why. Lowering the limit takes effect at once. Raising it takes effect only after a 24-hour wait.

What the user experiences:

- **Seeing and changing the limit.** In the limit section on the existing My Account screen: the current limit, the amount used today, and a field to ask for a new value.
- **Asking for an increase.** The app shows the current limit, the requested value, and the date and time it takes effect. The user can cancel the pending increase.
- **A refused payment.** The message gives the limit, the amount used today and the amount available today, with a shortcut to the limit section.

## What makes it different

**Against doing nothing.** Today the login password is the only protection (from the app's current behaviour). Once someone is in the account, nothing stands between them and the whole balance.

**Against a transaction PIN.** The intuitive first step, a transaction PIN, protects against the smaller problem: it does nothing when the victim types the PIN themselves. A limit bounds the loss whoever starts the payment.

**Friction sits where the risk is.** A user paying within the limit notices nothing. The cost appears only at the ceiling: on a payment above it, or on raising it, which is the dangerous operation. A PIN interrupts every payment.

**It is the control regulators name.** Brazil's central bank mandates limits with slow increases, and the EU's provisional payment-services deal would require providers to offer them. See [the decision matrix](../research-transaction-fraud-prevention-mechanisms/research-transaction-fraud-prevention-mechanisms.md#decision-matrix).

**The limit of this claim.** The research found no measurement of the effect of limits on their own; the case rests on regulation, market practice and mechanism. Regulators frame limits mainly against takeover and coercion, and a patient scammer can coach a victim to raise the limit and wait.

## Who it serves

**Primary: the customer who pays other people through the app day to day.** They split bills, pay people they know and get paid. They are not a security expert and do not want to think about it. They want to keep paying without friction, and to know that if they fall for a scam or lose an unlocked phone, the damage has a ceiling. Great, for them, is never noticing the limit in normal use and, when it does stop something, understanding at once why and what to do.

**Secondary: the institution's risk and compliance team.** They want to be able to state that a loss ceiling exists per customer, enforced by the system, and that raising it takes time. Great, for them, is an objective rule they can demonstrate to an auditor.

## Success criteria

**Product signals, checkable by automated test:**

1. No payment that would exceed the limit completes, whether through the screen or by calling the API directly, including accepting a payment request. The maximum a customer can send in a calendar day equals their limit.
2. A refused payment changes no balance and sends no notification to the recipient.
3. The refusal message gives the limit, the amount used today and the amount available today.
4. A lowered limit applies to the very next payment.
5. A raised limit does not apply before the 24-hour wait ends, and does apply after it. A cancelled pending increase never applies.
6. Payments within the limit keep working exactly as they do today.

**Business signal, to track after launch:**

7. Fewer than 5% of payment attempts are refused by the limit, per month. It is measured outside the app, from the API's records. Counting every refusal avoids having to define a "legitimate" payment: if total refusals stay under 5%, refusals of legitimate payments do too. For this to be measurable, a refusal by the limit must be identifiable in the records, with its own error code.

No fraud-reduction target is set. The research found no measurement of the effect of limits, and this sample app has no real fraud data to use as a baseline.

## Scope

**Parameters for v1:**

| Parameter | Value | Why |
|---|---|---|
| Period | Calendar day, midnight to midnight | Simpler to explain and to test than a rolling 24-hour window. Accepted cost: up to twice the limit can move across midnight. |
| Default limit | $1,000 per day | Protects a user who never opens the limit section. |
| Wait before an increase applies | 24 hours | The minimum in the Brazilian rule the research read. |

In the app's seed data, payments range from $10 to $499 with a median of $257, so the default allows three typical payments a day. Whether that meets the 5% target is unknown: the seed data has no realistic pattern of payments per day.

**In v1:**

- A daily limit per user, cumulative, enforced by the API.
- Refusal of a payment that would exceed the limit, with the agreed message.
- The limit also applies when the user accepts a payment request, because accepting sends money too. Without this, a scammer could bypass the limit by sending the victim a payment request to accept.
- A limit section on My Account: current limit, amount used today, a field for a new value.
- Immediate decrease; increase after the 24-hour wait, with the option to cancel a pending increase.

**Outside v1:**

- A lower night-time limit.
- Trusted recipients with their own limit.
- A PIN or password to authorise a limit increase.
- A per-transaction limit separate from the daily one.
- Scam warnings and behaviour-based risk analysis.

## Vision

The personal limit is the first layer of a control the customer commands. The next layers follow the same principle of putting friction where the risk is:

- **A lower night-time limit**, for the hours when the customer does not normally pay anyone.
- **Trusted recipients** with their own limit, so that paying the rent does not mean raising the ceiling for everyone.
- **A second confirmation to raise the ceiling**, such as a PIN, making it harder for someone else to increase the limit.

With real usage data, the fixed limit can evolve into one adjusted to each customer's behaviour, the direction Brazilian regulation already points in.

## Open questions

Raised by review; none blocks this brief. Owner: the product manager, to settle in the PRD.

- **The 5% target:** what happens if it is missed, and whether to refine the measure later by excluding refusals followed by a fraud report.
- **What counts toward the daily total:** sent payments and accepted payment requests only, or also transfers out to a bank account? Do refunds offset it?
- **Midnight:** which time zone defines it?
- **Bounds:** is there a maximum or a minimum a user can set? Is zero allowed?
- **Pending increase:** what happens to it if the user lowers the limit, or asks for a second increase? Is the user notified when an increase is requested?
- **Existing users:** do they get the default at launch?
- **Conflicts:** two simultaneous payments that together exceed the limit.
- **Refused acceptance:** what does the requester see when their payment request cannot be accepted because of the limit?
