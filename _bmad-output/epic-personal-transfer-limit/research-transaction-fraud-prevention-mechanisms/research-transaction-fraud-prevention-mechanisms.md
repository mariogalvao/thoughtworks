---
title: 'domain research: transaction fraud prevention mechanisms'
type: 'domain'
topic: 'transaction fraud prevention mechanisms'
decision: 'Which transaction-fraud prevention mechanism to implement first in a peer-to-peer payment app'
source: 'native run'
status: complete
claims_verified: 5
claims_unverified: 8
preset: 'standard'
validation: 'normal'
created: '2026-12-13'
updated: '2026-12-13'
---

# Domain research: transaction fraud prevention mechanisms

**Decision this research serves:** which transaction-fraud prevention mechanism to implement first in a peer-to-peer payment app.

## Executive summary

**Recommendation: implement a personal transfer limit first — a user-set cap on the total a user can send in a period, enforced by the API, where lowering the limit is immediate and raising it only takes effect after a waiting period.** A transaction PIN, the intuitive first choice, ranks last of the four finalists.

Three findings drive this:

1. **On account-to-account rails, scams outweigh account takeover.** In the EEA, payments the victim was manipulated into making were 74% of fraudulent credit-transfer value in 2024 [1]. In the UK in 2025, authorised push payment (APP) scams cost GBP 576.4m against GBP 104.4m of unauthorised remote-banking fraud [3].
2. **Authentication does not stop a payment the victim makes themselves.** OWASP says so directly, and the EBA/ECB report fraudsters manipulating legitimate users into authenticating [2][4]. NIST notes that PINs can be socially engineered out of the user [5]. No source we found measured the effect of a transaction PIN alone, and no regulator text we found mandates one.
3. **Limits are the control regulators actually name.** Brazil's central bank mandates a default night cap, user-managed limits, a 24 to 48 hour wait for increases and immediate decreases [8][9]. The EU's provisional 2025 payment-services deal would require providers to offer spending limits [12].

**Biggest caveat:** no source we found isolates a measured fraud-reduction effect for any single control, limits included. The case for limits rests on regulatory mandate, market practice and mechanism (a cap bounds the loss whoever initiates the payment), not on a measured effect size.

**Applicability:** the sample app is a generic peer-to-peer wallet. Brazilian, EU and UK rules are used here as evidence of what regulators consider effective, not as law that binds this app.

## Requirements agreed before research

Approved by the user at the plan gate on 2026-12-13.

**Hard gates** (a candidate failing one is cut):

- G1. Works inside the app with no external service.
- G2. The rule is enforced at the API, not only on screen.
- G3. Rules are objective and testable.
- G4. The first story is small and, on its own, demonstrates product value to a CIO.

**Weighted criteria:** fraud-type coverage 30% · market and regulatory backing 25% · demo clarity 20% · implementation size and risk 15% · friction for legitimate users 10%.

## Fraud typology and control effectiveness

**Two families, with different defences.** *Unauthorised* fraud is a payment the account holder did not make: stolen credentials, a stolen unlocked phone, account takeover. *Authorised push payment (APP)* fraud is a payment the account holder makes themselves after being deceived.

**APP scams dominate account-to-account payments.**

- EEA, 2024: "manipulation of the payer" rose from 65% to 74% of fraudulent credit-transfer value in a year. Users bore about 85% of credit-transfer fraud losses, against about 38% for cards [1].
- UK, 2025: APP fraud was GBP 576.4m, up 19%. Unauthorised fraud was larger in total (GBP 703.4m) but card-dominated; its remote-banking part was GBP 104.4m, down 27% [3].
- Cards are the opposite case: over 90% of EEA card fraud value is unauthorised [1].

**What authentication does and does not do.**

- Strong customer authentication (SCA) works against the fraud it was designed for. EEA card payments without SCA had twice the fraud rate of those with it in 2024 [1].
- For credit transfers the same report shows *higher* fraud rates on SCA-authenticated payments. It attributes this to SCA being applied to riskier payments, adds that this "does not imply that SCA is less effective", and reports that fraudsters now manipulate legitimate users into authenticating fraudulent transactions (paraphrase) [1][2].
- OWASP: "Social engineering methods can be used despite authentication and operation authorization methods" [4].
- NIST: passwords and PINs are not phishing-resistant (high confidence); its threat tables add that they can be observed on entry and socially engineered out of the user (medium confidence) [5].
- UK Finance reports criminals obtaining one-time passcodes by social engineering [3].

**Recovery after the fact is weak.** Brazil's central bank reports that its refund mechanism (MED) recovered on average 9.3% of contested value in 2025, because funds are dispersed quickly [6]. Prevention before the payment matters more than recovery after it.

**Evidence on scam-specific controls is thin.**

- A PSR-commissioned evaluation found the value of APP scams sent over Faster Payments about 21% lower after mandatory reimbursement began (medium confidence, single source, before/after comparison). Providers reported adding targeted warnings, hold-and-release and payment delays; the evaluation measures the policy as a whole and isolates no single control, Confirmation of Payee included [24].
- In the same evaluation, some providers described moving "away from simple value-based thresholds towards more targeted, analytics-led interventions" (self-reported in interviews) [24].
- Warnings alone are doubtful: a simulated-bank experiment found their effect decays with increasing exposure to fraud, and a review for the US FTC notes in-the-moment warnings often fail (both low confidence, seen as search excerpts only) [29][30].
- UK rules let providers delay a suspicious payment by up to four business days (read in the Treasury's note on the near-final draft; the final instrument was seen only as an excerpt). The Treasury's rationale is an expectation, with no evidence cited [25].

## Rules of the game

**Brazil (Banco Central do Brasil).** The most prescriptive regime found, and the only one that specifies limit mechanics.

- Night cap: institutions must cap at R$ 1,000 the *total* sent per account between 20h and 6h between individuals. It is cumulative for the period, not per transaction, and applies within each payment arrangement — Pix, TED and other transfers [8].
- For Pix the R$ 1,000 night limit is a default the user may ask to change [9].
- Limit changes: across transfer types, an increase requested through electronic channels takes effect after at least 24 hours [8]. For Pix, a request to lower a limit must be accepted immediately, and an increase, which the provider may accept at its discretion, takes effect between 24 and 48 hours after the request [9].
- Registered recipients: customers may pre-register accounts allowed to receive above their limits; the registration takes effect after at least 24 hours [8], and between 24 and 48 hours for Pix [9].
- Providers must offer limit management inside the app [9].
- Since September 2025, Pix limits must reflect the user's risk profile, including the authentication level used and whether the recipient is pre-registered [9].
- Unregistered devices are capped at R$ 200 per transaction and R$ 1,000 per day [10].
- The receiving institution may block suspicious funds for up to 72 hours [7]. A refund claim stands "even if the paying user authorised the transaction by password or by any biometric mechanism", but institutions owe no refund from their own funds, provided they followed the Pix rules on authorising and rejecting transactions [7]. The guide read is version 4.4, published under a "future versions" path; which version is in force was not confirmed.

**European Union.**

- SCA requires two elements "from different categories" (knowledge, possession, inherence) [11]. A PIN on top of a password is two knowledge elements: permitted as an extra layer, but not SCA by itself. The second half of that sentence is our inference from the EBA's answer (medium confidence).
- The provisional deal on the Payment Services Regulation (November 2025) requires providers to offer "spending limits and blocking measures", to check that the payee's name matches the account identifier, and makes providers liable for losses when fraud-prevention mechanisms are missing [12]. Its adoption status since then was not verified.

**United Kingdom.** Mandatory reimbursement of APP fraud victims since 7 October 2024, up to GBP 85,000, split 50:50 between the sending and receiving firms [13][14].

**United States.** Regulation E covers peer-to-peer transfers a third party initiates with stolen access information. The CFPB's FAQs do not extend it to payments the consumer initiates after being scammed [15] (medium confidence: an argument from absence in one document).

**What no regulator text we found requires:** a transaction PIN or password, or a cooling-off delay specifically for payments to new payees.

## What payment apps ship

Seven products covered: Venmo, Cash App, Monzo, Revolut, Nubank, PicPay, Mercado Pago. Zelle, PayPal and Wise were not covered. Every source is the company's own page, so none is independently confirmed. Revolut and Mercado Pago pages blocked the fetcher and were seen only as search excerpts (low confidence).

**The baseline is a short PIN or biometric check at payment time.** It appears in all seven, with low confidence for Revolut and Mercado Pago, where it was seen only in excerpts and, for Mercado Pago, only for limit changes.

- Opt-in at Venmo, Cash App and PicPay [17][18][19][20]. Cash App's is a 4-digit code the user can apply to sending payments only [19].
- Mandatory at Nubank: a 4-digit password, separate from the 8-digit app password, validates every in-app transaction [16].

**Brazilian apps add the regulatory limit model.** Day and night limits editable in the app, increases effective in 24 to 48 hours, decreases immediate (Nubank read [16]; PicPay and Mercado Pago seen as excerpts, low confidence [23][27]).

**The differentiators layer extra checks above a user-set amount.**

- Monzo (opt-in): the user sets a daily allowance; payments above it need at least two of three extra checks — a known location, a trusted contact who reviews the payment, or a secret QR code [21].
- Nubank Modo Rua: outside registered Wi-Fi networks, transfers are limited to a user-set amount; going above it requires facial recognition [16].
- Revolut: a user-set limit above which biometrics are required, and a delay for transfers away from trusted locations (low confidence; sources conflict on whether the delay is a fixed hour or 30 minutes to 6 hours) [22].

**Trusted recipients:** Nubank's Lista de Confiança and Mercado Pago's safe contacts allow higher limits for named people [16][23] (Mercado Pago: excerpt only, low confidence).

**Scam warnings before sending:** Nubank and Cash App [16][18]. Cash App claims its warnings "blocked $2B+ in P2P scams since 2020" (self-reported) [18].

**Lockout parameters:** no product page read publishes a wrong-attempt limit. Search excerpts of Brazilian bank help pages point to three wrong attempts for a transaction password (low confidence, none read) [28]. NIST sets an upper bound of 100 consecutive failures for a password and 10 for a local activation PIN [5].

## Candidate screen

| Candidate | Outcome | Reason |
|---|---|---|
| Transaction PIN on every payment | Finalist A | Passes all gates. |
| Personal transfer limit with delayed increase | Finalist B | Passes all gates. |
| New-recipient protection (lower limit until a recipient is trusted) | Finalist C | Passes all gates. |
| User-set limit with PIN step-up above it | Finalist D | Passes all gates; first story would be the limit alone. |
| Re-authentication with the login password | Cut | Dominated by A. OWASP says authentication and transaction authorisation should not use the same credential [4]. |
| Scam warnings / reinforced confirmation | Cut at G2 | A warning is a screen behaviour; there is no rule for the API to enforce. Evidence of effect is also weak [29][30]. |
| Trusted devices, networks or locations | Cut at G1 | Needs device or network signals the app does not have. Market reference only [16][21]. |
| Payee name confirmation | Cut | Not applicable: the app pays a contact chosen by name from a list, not an account number. |

## Decision matrix

Scores are 1 (worst) to 5 (best), assigned by the analyst from the evidence above. They are judgments, not measurements; re-weight freely.

| Criterion (weight) | A. PIN every payment | B. Limit, delayed increase | C. New-recipient protection | D. Limit + PIN step-up |
|---|---|---|---|---|
| Fraud-type coverage (30%) | 2 | 4 | 4 | 3 |
| Market and regulatory backing (25%) | 3 | 5 | 4 | 4 |
| Demo clarity (20%) | 5 | 4 | 3 | 4 |
| Implementation size and risk (15%) | 3 | 4 | 3 | 2 |
| Friction for legitimate users (10%) | 2 | 4 | 3 | 4 |
| **Weighted total** | **3.00** | **4.25** | **3.55** | **3.40** |

**Why each score.**

- **Coverage.** A stops someone else using an open session and nothing else; the victim of a scam types the PIN themselves [1][4]. B bounds the loss whoever initiates the payment, and the wait to raise the limit works against the urgency scams rely on; that second effect is mechanism, not measured. C targets the moment both fraud families share, a first payment to an unknown recipient. D is strong against takeover but lets a manipulated victim through by entering the PIN.
- **Backing.** B is mandated in Brazil and named in the EU deal [8][9][12]. C has Brazil's registered-recipient rule and the Australian banking industry's commitment to warnings and delays for new payees [8][9][26]. D matches the Monzo, Nubank and Revolut pattern (Revolut low confidence) and Brazil's 2025 rule tying limits to authentication level [9][16][21][22]. A is the market baseline, but no regulator text we found requires it, and a PIN added to a password would not by itself be SCA (our inference, medium confidence) [11].
- **Demo clarity.** A PIN prompt needs no explanation. A limits screen and a refused payment are nearly as clear. "New recipient" needs a sentence of setup.
- **Size and risk.** A handles a secret: hashing, lockout, set and change flows, and the risk of leaking the hash. B is a number, a sum and a comparison, plus a pending-change record for increases. D is A plus B.
- **Friction.** A interrupts every payment. B and D only act above the limit. C interrupts first payments, which are common in a peer-to-peer app.

## Cross-dimension insights

- **The intuitive answer and the evidence diverge.** The market baseline is a PIN, yet the fraud data says the largest losses come from payments a PIN cannot stop. A team that copied the market's most visible feature would protect against the smaller problem.
- **Regulation and product design converge on limits whose increase is slow.** Brazil's rule (decrease now, increase in 24 to 48 hours) and Monzo's design (changing an allowance needs an extra check) encode the same idea: the dangerous operation is raising the ceiling, so that is where the friction goes.
- **Authentication becomes useful once a limit exists.** Brazil's 2025 rule and the Monzo, Nubank and Revolut designs all use stronger authentication to unlock a higher amount, not to authorise every payment. That makes D a natural second step after B, not an alternative to it.

## Recommendations

1. **Pick B: a personal transfer limit with delayed increase.** Confidence basis: high for Brazil's rules [8][9] and Nubank's practice [16]; medium for the EU deal [12]; none for a measured effect, which no source we found provides. Feeds the product brief and PRD.
2. **First story: the API refuses a payment that would take the sender's total for the period above their limit, and the user can lower the limit with immediate effect.** It is small, has objective rules, and shows a loss ceiling on screen. Suggested following stories, in order: increases take effect after 24 hours; a lower night limit; trusted recipients with a higher limit. Feeds the PRD's scope and slicing.
3. **Make the limit cumulative per period, not per transaction.** A per-transaction cap is defeated by splitting a payment (our reasoning); Brazil's rule is cumulative [8]. Feeds an architecture constraint.
4. **Runner-up: C, new-recipient protection.** It wins if the priority becomes scams specifically, or if a later incident shows first payments to new recipients are where losses concentrate.
5. **Treat the transaction PIN as a later layer.** If it is built, use it to authorise raising a limit or paying above it, and follow OWASP and NIST: enforce it server-side, store it salted and hashed, never reuse the login credential, and limit failed attempts [4][5]. NIST caps consecutive failures at 100, or 10 for a local PIN; choosing a lower number is our recommendation. The rest is high-confidence guidance.

**Strongest argument against the pick.** No measured effect for limits was found in this research. Regulators frame them mainly against takeover and coercion, not persuasion; a patient scammer can coach a victim to raise the limit and wait; and some UK providers report moving away from simple value thresholds towards targeted interventions [24]. Limits also add friction to legitimate large payments.

**Cheapest reversibility hedge.** Keep the rule behind a single limit-check function at the API, so the threshold logic can later be replaced by a risk-based rule without touching the payment flow.

## Open questions

- **Measured effect of limits, delays, warnings and payee checks, each in isolation.** Not found. Would take access to provider data or a regulator evaluation that separates controls.
- **Resolução BCB 584/2026 amends Resolução 142 from 1 January 2027; its text was not read.** The articles on the night cap, the 24-hour wait and registered recipients are not listed as changed [8]. Read the act before quoting the Brazilian numbers after that date.
- **Adoption status of the EU Payment Services Regulation** after the November 2025 provisional deal [12].
- **Revolut's and Mercado Pago's exact parameters.** Pages blocked the fetcher; a browser read would settle them [22][23].
- **Wrong-attempt lockout thresholds in practice.** Only unread excerpts point to three attempts [28].
- **Split of Pix fraud between scams and account takeover.** Not found in the sources read.
- **EBA/ECB report inconsistency:** fraudulent credit transfers appear as EUR 2.5bn in the executive summary and EUR 2.2bn in the press release [1][2]. Neither figure is used above.

## Source appendix

| [n] | Supports | Publisher | Published | Accessed | Confidence |
|---|---|---|---|---|---|
| [1] | Fraud typology, SCA effect, share of losses borne by users (EEA) | [EBA / ECB, 2025 report on payment fraud](https://www.ecb.europa.eu/press/intro/publications/pdf/ecb.ebaecb202512.en.pdf) | 2025-12 | 2026-12-13 | high |
| [2] | SCA "remains effective" statement; fraudsters adapting | [ECB press release](https://www.ecb.europa.eu/press/pr/date/2025/html/ecb.pr251215~e133d9d683.en.html) | 2025-12-15 | 2026-12-13 | high |
| [3] | UK fraud losses by type, 2025 | [UK Finance, fraud report 2026 press release](https://www.ukfinance.org.uk/news-and-insight/press-release/fraud-report-2026-press-release) | 2026-06-15 | 2026-12-13 | high |
| [4] | Limits of authorisation against social engineering; transaction authorisation requirements | [OWASP Transaction Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html) | n.d. | 2026-12-13 | high |
| [5] | Password and PIN limits, storage and throttling rules | [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | 2025-08 (page timestamp) | 2026-12-13 | high; threat-table claims medium |
| [6] | MED recovery rate of 9.3% in 2025 | [Banco Central do Brasil, MED 2.0 presentation](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/MED/MED_2-0_Circuito_Pix-Dia_1.pdf) | 2025-10-14 | 2026-12-13 | high |
| [7] | Precautionary block up to 72h; MED scope and liability | [Banco Central do Brasil, Guia MED v4.4](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/versoes_futuras/Guia_MED-versao4-4.pdf) | 2026-07 | 2026-12-13 | medium (version in force not confirmed) |
| [8] | Night cap, 24h minimum for increases, registered recipients | [Banco Central do Brasil, Resolução BCB nº 142](https://www.bcb.gov.br/api/conteudo/app/normativos/exibenormativo?p1=Resolu%C3%A7%C3%A3o%20BCB&p2=142) | 2021-09-23 | 2026-12-13 | high |
| [9] | Pix limit management, 24–48h increases, immediate decreases, risk-based limits | [Banco Central do Brasil, Instrução Normativa BCB nº 512](https://www.bcb.gov.br/api/conteudo/app/normativos/exibenormativo?p1=Instru%C3%A7%C3%A3o%20Normativa%20BCB&p2=512) | 2024-08-30 | 2026-12-13 | high |
| [10] | Unregistered-device caps (Resolução BCB 403) | [Agência Brasil](https://agenciabrasil.ebc.com.br/economia/noticia/2024-07/banco-central-faz-ajustes-para-aperfeicoar-seguranca-do-pix) | 2024-07-22 | 2026-12-13 | medium |
| [11] | SCA needs two elements from different categories | [European Banking Authority, Q&A 2020_5619](https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2020_5619) | 2021-04-23 | 2026-12-13 | high |
| [12] | EU payment-services deal: spending limits, payee check, liability | [European Parliament press release](https://www.europarl.europa.eu/news/en/press-room/20251121IPR31540/payment-services-deal-more-protection-from-online-fraud-and-hidden-fees) | 2025-11-27 | 2026-12-13 | medium |
| [13] | UK APP reimbursement: start date, cap, conditions | [Payment Systems Regulator, consumer page](https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections/) | n.d. | 2026-12-13 | high |
| [14] | UK 50:50 cost split | [Payment Systems Regulator, APP scams](https://www.psr.org.uk/our-work/app-scams/) | n.d. | 2026-12-13 | high |
| [15] | Regulation E coverage of P2P transfers | [Consumer Financial Protection Bureau, EFT FAQs](https://www.consumerfinance.gov/compliance/compliance-resources/deposit-accounts-resources/electronic-fund-transfers/electronic-fund-transfers-faqs/) | 2025-01-16 | 2026-12-13 | high |
| [16] | Nubank 4-digit password, Pix limits, Modo Rua, Lista de Confiança | [Nubank, Central de Proteção](https://nubank.com.br/ajuda-e-seguranca/central-de-protecao) | n.d. | 2026-12-13 | high |
| [17] | Venmo passcode | [Venmo help center](https://help.venmo.com/cs/articles/login-security-vhel151) | n.d. | 2026-12-13 | high |
| [18] | Cash App Security Lock and scam warnings | [Cash App security page](https://cash.app/security) | n.d. | 2026-12-13 | medium |
| [19] | Cash App 4-digit code, payments-only option | [Cash App help, Enable Security Lock](https://cash.app/help/us/en-us/3120-enable-security-lock) | n.d. | 2026-12-13 | high |
| [20] | PicPay password and biometric authorisation | [PicPay help center](https://meajuda.picpay.com/hc/pt-br/articles/360044668791-Como-eu-deixo-minha-conta-PicPay-mais-segura) | n.d. | 2026-12-13 | high |
| [21] | Monzo allowances and extra checks | [Monzo blog](https://monzo.com/blog/introducing-our-industry-first-security-tools) | 2024-07-28 | 2026-12-13 | medium |
| [22] | Revolut Wealth Protection and Street Mode | [Revolut blog](https://www.revolut.com/blog/post/street-mode/) (search excerpt only) | n.d. | 2026-12-13 | low |
| [23] | Mercado Pago limits and safe contacts | [Mercado Pago blog](https://www.mercadopago.com.br/blog/como-funciona-limite-pix-mercado-pago) (search excerpt only) | n.d. | 2026-12-13 | low |
| [24] | UK APP scam value after reimbursement; provider responses | [Frontier Economics for the PSR](https://www.frontier-economics.com/media/2ctd3jq2/app-fraud-evaluation-final-summary-report-26-06-26.pdf) | 2026-07-01 | 2026-12-13 | medium |
| [25] | UK payment delays of up to four business days | [HM Treasury policy note on the draft regulations](https://assets.publishing.service.gov.uk/media/65eed7233649a26deded630f/Policy_note.pdf) | 2024-03 | 2026-12-13 | high for policy intent |
| [26] | Australia: industry commitment to warnings and delays for new payees | [Australian Banking Association, Scam-Safe Accord](https://www.ausbanking.org.au/new-scam-safe-accord) | 2023-11-24 | 2026-12-13 | high |
| [27] | PicPay Pix limit increases in 24–48h | [PicPay help center, Pix daily limit](https://meajuda.picpay.com/hc/pt-br/articles/4408058807187-Como-eu-aumento-meu-limite-di%C3%A1rio-do-Pix) (search excerpt only) | n.d. | 2026-12-13 | low |
| [28] | Lockout after three wrong attempts (Brazilian banks) | [Itaú help](https://www.itau.com.br/atendimento-itau/para-voce/acessos/como-cadastro-ou-desbloqueio-minha-senha-eletronica-itau) (search excerpt only) | n.d. | 2026-12-13 | low |
| [29] | Warning effectiveness decays with increasing exposure to fraud | [University of Nottingham CeDEx paper](https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf) (search excerpt only) | 2023 | 2026-12-13 | low |
| [30] | In-the-moment warnings often fail | [FTC, review of scam prevention messaging research](https://consumer.ftc.gov/system/files/consumer_ftc_gov/pdf/A%20Review%20of%20Scam%20Prevention%20Messaging%20Research.pdf) (search excerpt only) | 2024-04 | 2026-12-13 | low |

## Staleness map

Computed with `recon_kit.py staleness` from the claims ledger, using these windows from publication date: regulatory 6 months, quantitative 12, practice 18, guidance 36. The script counts from when a source was published, so long-standing rules show as overdue even when checked today; the last column says what was actually confirmed on 2026-12-13.

| Claim | Class | Published | Re-check due | Status on 2026-12-13 |
|---|---|---|---|---|
| [8] Brazil night cap, 24h wait, registered recipients | regulatory | 2021-09 | overdue by window | Confirmed in force in the regulator's database. **Amended from 2027-01-01 by Resolução BCB 584/2026 (not read).** |
| [9] Brazil Pix limit management | regulatory | 2024-08 | overdue by window | Confirmed in force, including the 2025 amendment. |
| [11] EU SCA needs two categories | regulatory | 2021-04 | overdue by window | Not re-checked for later EBA positions. |
| [12] EU payment-services deal | regulatory | 2025-11 | 2026-05 (overdue) | Adoption status not verified. |
| [13] UK APP reimbursement | regulatory | 2024-10 | 2025-04 (overdue) | Regulator page read today; cap changes since 2024 not checked. |
| [1] EEA fraud typology | quantitative | 2025-12 | 2026-12 (due now) | Latest edition found; a 2026 edition may be imminent. |
| [6] Pix MED recovery rate | quantitative | 2025-10 | 2026-10 (overdue) | No newer figure found. |
| [21] Monzo allowances | practice | 2024-07 | 2026-01 (overdue) | Blog post older than the 18-month window; current help page not read. |
| [3] UK fraud losses | quantitative | 2026-06 | 2027-06 | Current. |
| [24] UK APP scam value after reimbursement | quantitative | 2026-07 | 2027-07 | Current. |
| [16] Nubank controls | practice | n.d. (read 2026-12) | 2028-06 | Current. |
| [22] Revolut controls | practice | n.d. (search summary says 2026-09) | 2028-03 | Low confidence regardless of date. |
| [4] OWASP and NIST guidance | guidance | 2025-08 | 2028-08 | Current. |

**Earliest re-check that matters: 1 January 2027**, when the amended Brazilian resolution takes effect. This report selects between candidates; refresh it before acting on it after mid-2027.
