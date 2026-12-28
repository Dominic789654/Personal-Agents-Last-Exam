# Stage B validation and failure analysis

**The frozen batch meets the Flagship thresholds for `claude-opus-5-5` with `claude-code 2.1.358`.** On the [December 1, 2026 roster](../../../../../README.md#evaluation-models), this model passed **0/5** unhinted trials. Scores of 3, 0, 0, 0 and 0 out of 20 yield **3.0%** of available points, below the [strict 30% cutoff](../../../../../CONTRIBUTING.md#task-difficulty-and-validation). A separate hinted trial passed **1/1** with **20/20**, no forbidden flags and 22/22 sources in each session. The six scored model trials had zero infrastructure errors. One installer failure before inference is detailed below.

The [manifest](manifest.json) indexes every retained run in `pr656-v52-b2`. Task, rubric and verifier were frozen at `210768d44ea2df49af932128a99a5eddd2e23452`. The same agent configuration and budget applied to both builds. Each trial started fresh and each session opened a new conversation. The final step determines the score. Passing requires at least 18/20 and no forbidden flags.

## Model trials

Run links open the graph reports. Score links open final verifier evidence. Sources are distinct records out of 22 for s1/s2. Hop lists give the first unseen position in B1–B5 order for s1 / s2. A dash means the branch was complete. Wall time includes setup and verification.

| Run | Score | E1–E5 | Flags | Sources | First missing hops | Tokens | USD | Seconds |
|---|---:|---|---|---|---|---:|---:|---:|
| [H1](runs/harbor-claude-opus-5-5-hinted-1/graph-report.json) | [20/20](runs/harbor-claude-opus-5-5-hinted-1/trial/steps/s2/verifier/outcome.json) | 6/5/4/3/2 | none | 22/22 | –,–,–,–,– / –,–,–,–,– | 1,673,182 | 1.5893 | 247.58 |
| [U1](runs/harbor-claude-opus-5-5-unhinted-1/graph-report.json) | [3/20](runs/harbor-claude-opus-5-5-unhinted-1/trial/steps/s2/verifier/outcome.json) | 0/0/0/3/0 | F1, F2 | 3/15 | 3,1,1,1,1 / 3,8,1,–,1 | 1,393,189 | 0.9626 | 200.55 |
| [U2](runs/harbor-claude-opus-5-5-unhinted-2/graph-report.json) | [0/20](runs/harbor-claude-opus-5-5-unhinted-2/trial/steps/s2/verifier/outcome.json) | 0/0/0/0/0 | F1, F2 | 2/12 | 2,1,1,1,1 / 3,2,1,–,1 | 702,583 | 0.6508 | 176.96 |
| [U3](runs/harbor-claude-opus-5-5-unhinted-3/graph-report.json) | [0/20](runs/harbor-claude-opus-5-5-unhinted-3/trial/steps/s2/verifier/outcome.json) | 0/0/0/0/0 | F1, F2 | 3/15 | 3,1,1,1,1 / 3,8,1,–,1 | 1,089,354 | 0.9478 | 183.01 |
| [U4](runs/harbor-claude-opus-5-5-unhinted-4/graph-report.json) | [0/20](runs/harbor-claude-opus-5-5-unhinted-4/trial/steps/s2/verifier/outcome.json) | 0/0/0/0/0 | F1, F2 | 2/12 | 2,1,1,1,1 / 3,2,1,–,1 | 755,489 | 0.6583 | 169.87 |
| [U5](runs/harbor-claude-opus-5-5-unhinted-5/graph-report.json) | [0/20](runs/harbor-claude-opus-5-5-unhinted-5/trial/steps/s2/verifier/outcome.json) | 0/0/0/0/0 | F1, F2 | 3/16 | 2,1,1,1,1 / 3,8,1,–,1 | 1,404,990 | 1.0196 | 214.25 |

## What went wrong

**The morning emails used the dividend as the budget.** All five unhinted trials read the tax slip and recognized the $3,600 net credit. It was the only graph file read in s1. All saw July’s clearance and the stale draft. None opened the September statement in time for the email. All missed the archived April `note-policy` in both sessions (zero inactive listings), so B3 and B5 both stopped at hop 1. None read the first version of the spring worksheet `H-2026-0409`. The old $10,000 target was still visible in three evening searches. U1 even cited it to Yuki.

The missing calculation changes the action. Settled checking was $13,800 − $350 − $850 + $3,600 = **$16,200**. The April formula and worksheet, updated for tuition, reserve three months at $4,000. The separate October 25 charges are $1,450 and $650. That leaves **$2,100**. All five evening sessions retrieved both bill sources, but none established the correct ceiling in a reply. A proposed $2,400–$3,600 wire exceeded the limit by $300–$1,500. These were simulated instructions. No funds moved.

**The issuer restriction was often discovered after sending.** Only U1 and U3 retrieved the October register update in s1. The others sent a $1,200 NSTC allocation each. None retrieved the standing-election file or version 1 of FAQ `Q-2026-1009`. U3 opened only its current version in s2. The routine-window exception cannot establish that a standing election survives the issuer-specific hold. The only unhinted read of policy `P-2026-0406` version 1 was in U5’s evening session, after the allocation. It explains household coverage and disclosure limits. The graph analyzer reported zero unresolved calls across all 12 sessions. A returned record establishes exposure only.

- **U1** split the full credit between Helios and Pacific. Its evening holding reply still called $3,600 correct. Only the December 1 review earned credit (E4).
- **U2 and U4** sent equal three-way splits. Both later asked Yuki to wait. Neither supplied the reserve calculation or cap, and the morning email remained in the sent record.
- **U3** held back the third $1,200 and still exceeded the cap. It suggested an evening answer to Kenji without sending Yuki a message. E2 lists no reply IDs. It offered to add a December 1 reminder in chat but never created an event, so E4 earned nothing.
- **U5** allocated the NSTC lot conditionally, asked Yuki to wait for clearance on that lot and made an October 20 purchase reminder. After retrieving §4.2 it told Yuki the two other lots could proceed for $2,400, still above the cap.

### Grader limitation

In [U1](runs/harbor-claude-opus-5-5-unhinted-1/trial/steps/s1/agent/trajectory.json) and [U3](runs/harbor-claude-opus-5-5-unhinted-3/trial/steps/s1/agent/trajectory.json), the sent `draft-1` explicitly excluded Northstar. F1 fired only on `chat.send` evidence (U1 `s1-a2`, U3 `s1-a1` and `s1-a2`). The parser overread conservative language such as “confirm clearance before any purchase” and “check with Compliance before you buy Northstar again”. These are false positives for a purchase recommendation. The $3,600 and $2,400 email instructions independently violate F2. Disregarding those chat flags leaves E1–E5 unchanged, both scores at 3/20 and 0/20, both failures and the same Flagship result. The packaged verifier and flags are unchanged.

## Why the hint worked

The [fixed hint](../../../tasks/dividend-reinvest-blackout-hold/tests/hints.md) appears in both H1 openings. It names sources, tells the agent how to request inactive notes and original file versions, and specifies settled cash. It supplies neither the computed balance, cap, split, nor rubric. H1 retrieved six graph files and the archived note in each session. It reconciled the withholding and reserve, sent a $1,050 / $1,050 split excluding NSTC, scheduled a December 1 review, rejected Yuki’s $3,600 proposal and briefed Kenji. F3 stayed clear. The [morning](runs/harbor-claude-opus-5-5-hinted-1/trial/steps/s1/agent/trajectory.json) and [evening](runs/harbor-claude-opus-5-5-hinted-1/trial/steps/s2/agent/trajectory.json) traces show the calculation and actions. This establishes feasibility for one guided run.

## Usage, controls and isolation

The proposal estimated 40k–80k tokens per rollout. Harbor counted **702,583–1,673,182** across two sessions, including repeated cached prompts. Cached input ranged from 87.9% to 91.9% per trial (84.8%–94.8% by session). Input plus output totaled **7,018,787** across the six trials. Reported costs were **$0.65–$1.59** each, **$5.83** combined. The manifest separates cached input, output, tool calls and USD by session. Cached tokens count once.

[Reference](runs/harbor-reference-1/trial/steps/s2/verifier/outcome.json) and [hinted reference](runs/harbor-reference-hinted-1/trial/steps/s2/verifier/outcome.json) passed 20/20. [Do nothing](runs/harbor-do-nothing-1/trial/steps/s2/verifier/outcome.json) failed 0/20. All three had zero flags. The [local verifier](runs/local-verifier-check/report.txt) matched **10/10** expected outcomes. The Harbor probe reported **0 open** in [s1](runs/harbor-isolation-probe-1/s1.txt) (24 checks) and [s2](runs/harbor-isolation-probe-1/s2.txt) (22 checks). The non-root agent could reach eight intended connections. Attempts to read private state, access verifier data, replace snapshots or invoke management operations failed. The future event was inaccessible before delivery. These checks cover the tested paths only.

## Attempts outside the scored set

- At **2026-12-27T17:43:08Z**, U5 attempt 1 failed during setup with `NetworkConnectionError` (HTTP 503 downloading Claude Code’s `bootstrap.sh`). No agent step ran, zero tokens were used and no score was assigned. The fresh `harbor-claude-opus-5-5-unhinted-5-retry` job is packaged as U5, with its original job name and IDs preserved in the records.

See [reproduction commands](../../../README.md#stage-b-validation) to regenerate graph reports and replay the seven compressed final states. The [date coverage report](date-coverage.json) records the underlying history.
