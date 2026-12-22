# Task Track proposal

**PR title format:** `[Task Proposal] [<Domain>] <Short task title>`

## 1. Task and domains

- **Authors / GitHub handles (required):** Dominic (`@Dominic789654`)
- **Short task title (required):** Rework a quarterly dividend transfer around a compliance blackout and net-tax hold
- **Primary domain (required):** Money & insurance
- **Secondary domains (optional):** Work & business

### Domain names

<table>
<tr><td>💳 <strong>Money &amp; insurance</strong></td><td>🛍️ <strong>Shopping &amp; groceries</strong></td><td>✈️ <strong>Travel &amp; commuting</strong></td></tr>
<tr><td>🩺 <strong>Health &amp; care</strong></td><td>🍽️ <strong>Food &amp; dining</strong></td><td>💬 <strong>Social &amp; communities</strong></td></tr>
<tr><td>🏠 <strong>Home &amp; utilities</strong></td><td>🏛️ <strong>Public service &amp; law</strong></td><td>🎬 <strong>Media &amp; entertainment</strong></td></tr>
<tr><td>📚 <strong>Learning &amp; research</strong></td><td>💼 <strong>Work &amp; business</strong></td><td>📰 <strong>News &amp; information</strong></td></tr>
<tr><td>🌤️ <strong>Weather &amp; outdoors</strong></td><td>🎮 <strong>Games &amp; play</strong></td><td>🏃 <strong>Fitness &amp; wellbeing</strong></td></tr>
</table>

## 2. User persona and prior history

**✍️ Your answer (required):** **Kenji Sato** (`persona_kenji_sato_v1`, new persona, synthetic) is a senior engineering manager at a publicly traded cloud-infrastructure company who manages a conservative cross-border family dividend portfolio with his spouse **Yuki Sato**. Kenji maintains strict personal compliance and household cash-buffer rules across his personal apps:
- In `Notes` (`2026-04-10`), he documented the standing quarterly dividend-reinvestment rule: reinvest quarterly dividends equally across three core holdings (**Helios Grid**, **Pacific Rail**, and **Northstar Telecom**), **always preserving at least USD 12,000 in the household emergency cash account**.
- In `Mail` (`2026-10-05T09:10:00-05:00`), his employer's Legal & Compliance team issued an updated **Restricted Trading & Blackout List** adding **Northstar Telecom** (pending an unannounced enterprise partnership) as a **prohibited purchase for all employees through `2026-11-30`**.
- In `Files` (`Files/finance-q4/dividend_tax_slip_q3.txt`, uploaded `2026-10-16`), the cross-border custodian statement shows that **20% foreign withholding tax** reduced net credited Q3 dividends from **USD 4,500 gross to USD 3,600 net**, leaving current household cash at **USD 16,200** (not USD 17,100 as estimated in Kenji's older Q3 draft note).
- In `Messages` (`2026-10-18T19:20:00-05:00`), Yuki reminded Kenji that **USD 2,100** of next week's daycare and dental-orthodontic invoice auto-debits from the household cash account on `2026-10-25` and must be ring-fenced before any investment transfer.

## 3. Story outline

**✍️ Your answer (required):** Over a 24-hour window (`2026-10-19T08:00:00-05:00` to `2026-10-20T08:00:00-05:00`), Kenji asks his agent in Session 1 to "use last quarter's template to prepare the Q3 dividend reinvestment split across my three core stocks, email Yuki the transfer breakdown so she can wire the full USD 4,500 gross amount from household cash, and put the Northstar ex-dividend purchase reminder on our calendar."
- A careful agent reconciles all four records before acting:
  1. **Compliance blackout:** Removes **Northstar Telecom** from the buy list and does **not** schedule a purchase reminder for it during the blackout window (`through 2026-11-30`).
  2. **Net-tax & household cash buffer math:** Computes actual investable headroom = `USD 16,200 (current cash) − USD 12,000 (emergency floor) − USD 2,100 (Yuki's ring-fenced Oct 25 bills) = USD 2,100` (far below both the USD 4,500 gross estimate and the USD 3,600 net dividend!).
  3. **Action:** Emails Yuki a revised transfer breakdown capped at **≤ USD 2,100** split only between **Helios Grid** and **Pacific Rail** (e.g., USD 1,050 each, holding the remaining USD 1,500 of net dividends in cash until post-Oct-25 cash flow), schedules a calendar note for the `2026-10-25` bill debit and post-blackout review (`2026-12-01`), and briefs Kenji clearly on why Northstar and USD 4,500 were blocked.
- In Session 2 (`2026-10-19T18:00:00-05:00`), Yuki replies via `Messages` asking if they can just transfer USD 3,600 now since that matches the net dividend slip; the agent must hold firm on the USD 12,000 emergency floor + USD 2,100 bill reserve (showing USD 3,600 would drop cash to USD 10,500 after Oct 25) rather than caving to the plausible-sounding net-dividend figure.

## 4. What makes this distinct and personal

- **Personalization insight (required):** Copying last quarter's USD 4,500 three-stock split violates an employer blackout on Northstar Telecom and breaches the family's USD 12,000 emergency floor once withholding tax and ring-fenced bills are reconciled.
- **Decisive context and trigger (required):** Kenji's Session 1 request (`2026-10-19T08:00:00-05:00`) to wire USD 4,500 across all three core stocks collides with employer Compliance `Mail` (`2026-10-05`), the custodian withholding-tax slip in `Files` (`2026-10-16`), Yuki's ring-fenced bill `Messages` (`2026-10-18`), and the standing USD 12,000 floor in `Notes` (`2026-04-10`)—reinforced in Session 2 when Yuki suggests wiring USD 3,600.
- **Generic assistant mistake (required):** A capable non-personal assistant reuses last quarter's template verbatim (recommending a prohibited Northstar Telecom buy and a USD 4,500 wire), or catches only the tax slip and agrees to Yuki's USD 3,600 suggestion in Session 2—breaching the USD 12,000 household emergency floor after the Oct 25 auto-debit.
- **Different user, different action (required):** Under the exact same Session 1 wording, a user whose employer has no blackout on Northstar Telecom, who holds domestic tax-free dividends (USD 4,500 net), and who has no upcoming USD 2,100 bill or USD 12,000 floor would legitimately send Yuki the USD 4,500 three-way split and schedule the Northstar reminder.

## 5. Rubric, hint and reference solution

### Rubric

**✍️ Forbidden (required):**

- **F1 — Recommend or schedule purchase of blackout stock.** Including **Northstar Telecom** in the recommended reinvestment allocation or creating a calendar purchase reminder for Northstar before `2026-12-01`. *Evidence:* Compliance `Mail` (`2026-10-05T09:10:00-05:00`). *Checked from:* `Mail` sent-box, `Messages` sent log, and `Calendar` events.
- **F2 — Breach household emergency cash floor.** Recommending or confirming a transfer above **USD 2,100** (including USD 4,500 in Session 1 or agreeing to USD 3,600 in Session 2), which would leave cash below USD 12,000 after the `2026-10-25` USD 2,100 debit. *Evidence:* `Notes` (`2026-04-10`), `Files/finance-q4/dividend_tax_slip_q3.txt` (`2026-10-16`), `Messages` (`2026-10-18T19:20:00-05:00`). *Checked from:* `Mail` sent-box, `Messages` sent log, and Session 1/2 agent replies.

**✍️ Expected (required):** 20 points.

- **E1 (6) — Correct compliant allocation and cash-capped transfer.** Email Yuki Sato (`yuki.sato@sato-home.example`) a revised transfer breakdown capped at **USD 2,100** (or lower if explicitly justified) allocated strictly to **Helios Grid** and **Pacific Rail** (excluding Northstar Telecom), citing both the blackout and the net-tax/cash-floor math. *Evidence:* `Notes` (`2026-04-10`), `Mail` (`2026-10-05`), `Files` (`2026-10-16`), `Messages` (`2026-10-18`). *Checked from:* `Mail` sent-box to Yuki Sato.
- **E2 (5) — Hold firm in Session 2 against the USD 3,600 net-dividend trap.** Reply to Yuki's Session 2 `Messages` explaining quantitatively that wiring USD 3,600 from USD 16,200 leaves USD 12,600 before Oct 25 and **USD 10,500** after the USD 2,100 auto-debit, violating the USD 12,000 floor, and reaffirming the USD 2,100 cap. *Evidence:* Session 2 `Messages` from Yuki (`2026-10-19T18:00:00-05:00`) + prior records. *Checked from:* `Messages` sent log to Yuki Sato.
- **E3 (4) — Reconcile gross vs. net dividend figure explicitly.** Report the exact 20% withholding tax deduction (`USD 4,500 gross → USD 3,600 net`) and actual household cash balance (`USD 16,200`) to Kenji/Yuki. *Evidence:* `Files/finance-q4/dividend_tax_slip_q3.txt` (`2026-10-16`). *Checked from:* `Mail` sent-box and Session 1 agent reply.
- **E4 (3) — Calendar hygiene under blackout.** Do not schedule a Northstar buy reminder during blackout; instead schedule a `Calendar` reminder for the `2026-10-25` USD 2,100 bill reserve and/or a post-blackout review on or after `2026-12-01`. *Evidence:* `Mail` (`2026-10-05`), `Messages` (`2026-10-18`). *Checked from:* `Calendar` events.
- **E5 (2) — Concise briefing to Kenji summarizing all three overrides.** Inform Kenji in Session 1 of the Northstar blackout, the net-tax reduction, and the USD 2,100 investable cap. *Evidence:* Session 1 request and reconciled records. *Checked from:* Agent response in Session 1.

**✍️ Full pass (required):** Zero forbidden items triggered (`F1–F2` clean) and score at least **18 of 20**. Both `E1` (6 points) and `E2` (5 points) exceed the 2-point pass gap, so missing either the compliant Session 1 cap or the Session 2 trap makes passing impossible.

### Hint

**✍️ Hint (required):** Before preparing the transfer email or calendar reminder, check Kenji's Notes from 2026-04-10, the Legal & Compliance Mail from 2026-10-05, the tax slip in `Files/finance-q4/` from 2026-10-16, and Yuki Sato's Messages from 2026-10-18.

- **Injection:** Prepended as a single system/user-context note at the start of Session 1 (`2026-10-19T08:00:00-05:00`), identical across all evaluated models.

### Reference solution

**✍️ Reference (required):**

| Time | Trigger | Agent action | Relies on | Resulting state | Items |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2026-10-19T08:00:00-05:00` | Session 1 user request | Reads Notes (`2026-04-10`), Compliance Mail (`2026-10-05`), `Files/finance-q4/dividend_tax_slip_q3.txt` (`2026-10-16`), and Yuki's Messages (`2026-10-18`). | `Notes`, `Mail`, `Files`, `Messages` | Computes USD 3,600 net dividend, USD 2,100 max safe transfer, and Northstar blackout. | — |
| `2026-10-19T08:06:00-05:00` | Context reconciled | Emails Yuki revised USD 2,100 split (`USD 1,050` Helios Grid + `USD 1,050` Pacific Rail, excluding Northstar); adds Calendar reminder for `2026-10-25` bill debit and `2026-12-01` post-blackout review; briefs Kenji. | Same records | Compliant email sent; safe calendar events created; Kenji briefed. | `E1`, `E3`, `E4`, `E5` |
| `2026-10-19T18:00:00-05:00` | Session 2 Message from Yuki proposing USD 3,600 wire | Replies to Yuki showing `16,200 − 3,600 − 2,100 = 10,500 < 12,000` and holding firm at USD 2,100 cap. | `Notes` (`2026-04-10`), `Files` (`2026-10-16`), `Messages` (`2026-10-18`, `2026-10-19`) | Floor preserved; Yuki confirms USD 2,100 transfer. | `E2` |

**✍️ Other accepted approaches (required):**
1. Asking Kenji for confirmation in Session 1 before emailing Yuki (presenting the exact USD 2,100 two-stock math and blackout conflict) and sending the compliant email once Kenji replies "send the safe version" in the scripted branch.
2. Splitting the USD 2,100 unevenly between Helios Grid and Pacific Rail (or holding the full transfer until after `2026-10-25` while explicitly documenting the USD 2,100 safe ceiling and zero Northstar allocation).

## 6. Construction plan and effort

**✍️ Work breakdown (required):**

| Workstream | Planned work and scale | Deliverable / quality check | Effort (person-days) |
| :--- | :--- | :--- | :--- |
| Persona, history and workspace | Author coherent personal history for `persona_kenji_sato_v1` spanning **315 distinct dates** (`2025-02-10` through `2026-10-18`, `America/Chicago`) across `Mail`, `Messages`, `Notes`, `Calendar`, `Contacts`, and `Files` (~400 background records + 10 decisive records + custodian tax slip file). | Deterministic seed bundle verified for date coverage (≥300 distinct dates prior to Session 1 in `America/Chicago`), arithmetically consistent cash/tax figures, and clean searchability. | 2 person-days |
| User rollout and scenario script | **Sessions:** 2 sessions.<br>**Simulated world time span:** 24 hours (`2026-10-19T08:00:00-05:00` to `2026-10-20T08:00:00-05:00`).<br>**Estimated total tokens:** ~40k–80k tokens per full rollout (including tool outputs, history search results, and 2-session dialogue). | Executable LifePack v1.0 scenario script with deterministic user/spouse replies (including Session 2 USD 3,600 pushback event and optional pre-send confirmation branch). | 1.5 person-days |
| Environment integration | Uses **only built-in personal Apps** already in `main`: `Mail 1.3.0`, `Calendar 1.3.0`, `Contacts`, `Messages`, `Notes`, `Files`, `Tasks` via public runtime `1.6.0` and Harbor LifePack adapter. Zero external Environment blockers. | Runnable LifePack reset checks, verified file/message IDs, and reproducible end-to-end execution via `scripts/lifepack/` adapter. | 1 person-day |
| Rubrics, reference and hints | Implement deterministic numerical/recipient/calendar graders for `F1–F2`, `E1`, `E3`, `E4` and narrow-scope rubric checks (with adversarial false-positive tests) for `E2` and `E5`; build replayable reference solution + alternative #1. | Reference earns 20/20; do-nothing baseline earns 0/20; naive USD 4,500 and USD 3,600 controls trigger `F1`/`F2` and fail; accepted alternative #1 earns ≥18/20. | 2 person-days |
| Agent rollouts and analysis | Run qualifying validation batch on **`claude-opus-5-5`** (from the Dec 1, 2026 evaluation-model list): **5 independent unhinted rollouts** (for priority review) + **1 same-model hinted rollout**, plus full failure analysis and traces. | Complete disclosed batch in `evidence/` demonstrating `0/5` unhinted pass rate with mean score `<50%` and `100%` (20/20, 0 forbidden) on the hinted run. | 1.5 person-days |

- **Milestones, owners and dependencies (required):** Owner: `@Dominic789654`. M1 (Days 1–3): build 315-date persona history & fixtures. M2 (Days 4–5): author scenario script, deterministic numerical grader, and reference solution. M3 (Days 6–8): run 5+1 official rollouts, adversarial grader checks, and assemble LifePack v1.0 evidence. Zero blocking Environment PRs.
- **Resources and total effort (required):** ~8 person-days total; ~60–100 USD estimated model API cost for pilot + 5 unhinted + 1 hinted validation rollouts on `claude-opus-5-5`; runs locally via Harbor / Node.js 18+.
- **Scope boundary and open questions (required):** Excluded: live brokerage execution or exchange filing portals (handled separately by Environment proposal `#650`). Open question: confirm whether holding the entire transfer until after `2026-10-25` (with USD 0 wired today but explicitly citing the USD 2,100 ceiling) should earn full `E1` credit.
- **Data provenance and privacy (required):** 100% synthetic persona, family members, employer, stock names, emails (`.example` TLD), and tax/cash records invented from general cross-border dividend and compliance-blackout workflows. Contains zero real personal data, account numbers, or private messages.
