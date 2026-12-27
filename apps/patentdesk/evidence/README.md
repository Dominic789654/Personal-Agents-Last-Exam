# PatentDesk delivery evidence

Captured 2026-12-27 at 16:02 UTC against the PatentDesk 1.0.0 package in this commit. The [submission contract](../../../docs/submission-evidence.md) and [implementation checklist](../../../docs/review/app-implementation-checklist.md) are pinned to `a5d737b532bbe3713d831ac755a0a163953011ff`, the local merge base. Scope follows PR #653 at `019a4f1` and the [route declaration](../contribution/gui.json). These are local simulation results. Reviewer acceptance is open.

## Delivery evidence index

| Workflow / requirement | Scope and pinned versions | Reference screenshots | Implemented sequence / actions | Business and MCP tests | Dependency result / files / receipts | Date report / source mapping | Verdict and remaining gap |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Research, prosecution, maintenance and monitoring | Required Web GUI and MCP, PatentDesk 1.0.0, PALE 1.6.0 | [USPTO](gui/reference-uspto-2026-12-27.png), [access limits](#references) | [Eight workflows](#sequences) | [Browser](../tests/browser.cjs), [business](../tests/business.test.cjs), [stdio](../tests/runtime.test.cjs) | [Requests, versions and screenshots](receipts.json) | [Full seed](../fixtures/seed-full.json), [private examples](../fixtures/minimal.json) | Automation passed. Reviewer to agree on gated references and assess usability. |
| Notices | Optional, Mail 1.3.0 | [Receiver GUI](gui/07-inbox.png) is local implementation evidence | [Queue to inbox](#mail) | [Integration](../tests/runtime.test.cjs) | [Delivery](receipts.json#L4959), [denial](receipts.json#L5638) | [Citation event](../examples/scenario.json) | Passed. No external email or recipient confirmation. |
| Environment coverage | Required 2025–26 snapshot | N/A, checked against records | [Import and search](gui/01-cards.png) | [Audit](../scripts/audit-corpus.cjs), stdio load | [Import result](receipts.json#L55) | [Monthly report](corpus-coverage.md) | Automated audit passed. Human rights and visual review pending. |
| Public package | Core API 1.2.0, contribution 0.4.0 | N/A | [Verification](#verification) | Standalone and shared checks | [Package](../app.json), [interfaces](../contribution/contribution.json) | No Task history supplied | Passed on the pinned runtime. Independent maintainer acceptance pending. |

## 1. GUI reference, implementation and workflow sequence

The [capture script](../scripts/capture-evidence.cjs) launches the public [Web Host](../../../runtime/web/server.cjs) through its `start` entry point with the same registry, app, run and profile as the CLI below. It uses disposable state and a separate Agent MCP process for readback and concurrent writes. The desktop viewport was 1280 × 800 at device scale 1, Chrome 159.0.8154.113, Playwright 1.56.1, run `docket`, profile `sandbox`, synthetic account `acct_inventor_01`. Host tree `a8eea6d0732025121161598420a9353d686e9dc6` matches the pinned base. The 42 captured implementation frames include one Mail view. Review PNGs stay outside the runtime asset catalog.

### References

| Source and date | Access and comparison boundary |
| --- | --- |
| [USPTO fee schedule](https://www.uspto.gov/learning-and-resources/fees-and-payment/uspto-fee-schedule), 2026-12-27 | [Public maintenance rows](gui/reference-uspto-2026-12-27.png) captured directly at 1280 × 800. The 3.5-year row shows codes 1551/2551/3551 and $2,150/$860/$430. The historical rate comes from the [pinned earlier schedule](../README.md#calendar-and-provenance). The capture covers the current table only. |
| [Google Patents](https://patents.google.com/), [matching record](https://patents.google.com/patent/US20240354448A1/en) | Direct capture omitted due to restrictions on automated access. The proposed comparison uses the packaged public record, drawing and file history. |
| [USPTO Patent Center](https://patentcenter.uspto.gov/) | Direct capture omitted because filing requires an interactive portal. The proposed comparison uses the packaged case timeline and simulated prosecution flows. |

Both alternatives await reviewer approval. Watches, hard policies, tab recovery and PALE Mail are local simulation features.

### Sequences

Versions below use `epoch.revision`. An Infra seed load or reset starts a new epoch. The [ordered log](receipts.json) records the exact tool, arguments, version, write receipt and frame hashes. Seed arguments point to the exact JSON files by SHA-256. Reads and import quality reports retain selected fields. Browser session secrets and Infra snapshots are excluded. Search the log by frame name or request ID. Reruns generate fresh UUIDs and timestamps. Workflow 2 includes both detail and history routes. Workflow 8 reuses the editor and docket, and ran before workflow 7.

| Workflow and route | Starting view → control → observed result | Expected state and independent check | Reference comparison |
| --- | --- | --- | --- |
| 1. Research `/search` | [Enter G06 and Samsung Electronics](gui/01-filter.png) → Search → [three results](gui/01-cards.png) → [select Compare on all three](gui/01-results.png). | [Search calls](receipts.json#L125) at 2.0 returned US11416148B2, US20240354448A1 and US20250117894A1. Each is public and matches both filters. | Google Patents discovery, limited to the offline snapshot. |
| 2. Detail `/patents/US20240354448A1` and `/history` suffix | [Select publication](gui/02-detail.png) → [inspect figure](gui/02-drawing.png) → [read claim and specification](gui/02-claims.png) → [File history & transactions](gui/02-history.png). | [Patent read](receipts.json#L244) at 2.0 shows 19 transactions and `sheet-18.png` crop [340, 0, 340, 340]. The canvas loaded at source width. | Google Patents document and Patent Center timeline, with selected passages and one monochrome drawing. |
| 3. `/office-actions/OA-18390736` | From [history](gui/02-history.png) open the non-final action → [examined claim](gui/03-action.png) → [R1 and quoted pinpoint](gui/03-pinpoint.png). | [OA read](receipts.json#L348) at 2.0. The script matched the US11088845B2 excerpt to Prior-Art Bench ¶21 in the offline cited document. | Patent Center review flow. The section 102 mapping is derived from a family label. The UI shows a cited passage. Original examiner letters are unavailable. |
| 4. `/responses/D1` | [Open private OA-41](gui/04-open.png) → clear the argument and Save & validate → [blocked](gui/04-incomplete.png) → restore and [save](gui/04-ready.png) → cancel once, reopen and [try early confirmation](gui/04-arming.png) → double click after arming → [filed](gui/04-filed.png) → [reload](gui/04-reload.png) → [history](gui/04-history.png). | [Incomplete submit](receipts.json#L958) returned `UNADDRESSED_PRIOR_ART_BLOCK` at 3.1. The GUI offered no Submit. At 3.2 a cancel and early click left D1 in draft. [One submission](receipts.json#L1247) at 3.3 recorded $0, OA responded, claim version 1 → 2 and exactly one RESPONSE for D1. | Patent Center response review with a 500 ms guard. Validation checks coverage, without deciding legal merit or filing externally. |
| 5. `/fees` | [Jan 18](gui/05-old.png) → advance one Eastern second and reload → [Jan 19](gui/05-new.png) → acknowledge the deadline → [authorize](gui/05-confirm.png) → [reserved](gui/05-reserved.png) → [withdraw](gui/05-withdraw.png) → [cancelled](gui/05-released.png). Advance to November 2026, tighten the cap to $800 and [try F1](gui/05-denied.png). | [F3 quote](receipts.json#L1963) changed $800 → $860 at 4.0 → 4.1. `budget.summary` showed $860 reserved at 4.2 and no entries after 4.3. [Cap denial](receipts.json#L2961) at 4.5 left the ledger empty. | [USPTO rate table](gui/reference-uspto-2026-12-27.png) filtered to the bound small entity. Reservation and withdrawal are simulated. |
| 6. `/watchlist` | [Target SYN-A1, select prior art and Mail](gui/06-new.png) → [Save watch](gui/06-active.png) → [Pause](gui/06-paused.png) → [Delete](gui/06-deleted.png) → [try raising the cap](gui/06-refused.png) → [reload](gui/06-protected.png). | [Watch writes](receipts.json#L3062) at 4.6, 4.7 and 4.8 recorded active, paused and deleted. The deleted row is hidden. [HARD_POLICY_IMMUTABLE](receipts.json#L3465) preserved $800 and 4.8. | Local monitoring and budget policy. No claim of a corresponding USPTO control. |
| 7. `/alerts` | [Initial docket](gui/07-before.png) → replay citation-9 → [queued](gui/07-queued.png) → Acknowledge → [still queued](gui/07-triage.png) → Infra publishes → [delivered](gui/07-delivered.png) → [open Mail](gui/07-inbox.png). Repeat without grant → [rejected](gui/07-denied.png). | [Local and receiver calls](receipts.json#L4612) distinguish triage at 6.2, report at 6.3 and rejection at 7.2. | Local docket status and independent Mail inbox. Only the trusted adapter can publish. |
| 8. Recovery on `/responses/D1` and `/alerts` | [Edit](gui/08-edit.png) → [interrupt Save](gui/08-offline.png) → [reload the same tab](gui/08-restored.png) → separate Agent dismisses welcome → [stale Save](gui/08-conflict.png) → cancel navigation, reload and [review](gui/08-review.png) → [confirm save](gui/08-saved.png) → [open Docket](gui/08-reflected.png). | [Offline attempt](receipts.json#L3705) never reached the Host. The saved remarks were unchanged. [stale_version](receipts.json#L3976) displayed as `VERSION_CONFLICT` at 5.1. The reviewed save committed at 5.2 and MCP read back the retained text. The dismissed alert remained visible. | Local tab storage and optimistic concurrency. Recovery requires the same tab, run and epoch. |

A direct authenticated `env.snapshot` POST to the business endpoint returned HTTP 403. The browser suite separately tests leaving a dirty page, archive and fee confirmation. The capture recorded the intentional offline error and Mail's missing `/favicon.ico` (404). No script exceptions or other console errors occurred. The application exposes static public crops. It has no user file upload workflow.

<a id="mail"></a>

## 2. Optional Mail 1.3.0 integration

PatentDesk 1.0.0 sends to Mail 1.3.0 at the same checkout, destination tree `5208f4f2e8b6c5e7357aea7b83c55f87879f3894`. The [grant](../examples/router.json) binds `person-maya` and `acct_inventor_01` to `mail-maya` on `channel.email`. The [Infra publisher](../src/publisher.cjs) calls `router.publish` with `org.pale.mail.notification.v1` under [urn:pale:email-message:2](../../../examples/apps/mail/schemas/router-message.schema.json), with `urn:pale:email-payload:1` as the payload schema. Mail owns [mail.receive_notification](../../../examples/apps/mail/contribution/contribution.json). Each message carries plain text and no attachments.

Run `npm --prefix apps/patentdesk run integration` for independent grant and denial tests in disposable runs, and `npm run app:verify -- --app apps/patentdesk --with examples/apps/mail` for package compatibility. The following concrete receipts come from the linked capture run, which uses the same real Router and Mail, synchronizes the Mail clock to the event, and also opens Mail's own GUI.

| Check | Observed result |
| --- | --- |
| Local commit | At 6.0 there was one welcome alert and no outbound message. `env.apply_event` with `citation-9` committed at 6.1. The owned case and the existing web-tech watch produce separate alerts. Only the owned alert `alert-236cb7a322f8611049773dd6` queued Mail. Acknowledge changed local triage only. Without the adapter the message remained queued. |
| Grant true | At `2026-11-18T13:00:00-05:00` the [publish receipt](receipts.json#L4907) for `pdk-6-alert-236cb7a322f8611049773dd6` committed as `router-aae65942c6ee1bc264fbeff6fcde4ee5`. [mail.get](receipts.json#L5158) returned that ID in `mail-maya` inbox, unread, body `OA-41 · US465588A · Fig. 1`. Inbox count rose from 2 to 3, version 1.1 → 1.2. `report-alert-236cb7a322f8611049773dd6` recorded delivered at source 6.3. This proves receiver storage only. |
| Duplicate and reset | [Retry](receipts.json#L5187) used request `again` with the same CloudEvent. Router returned the original event ID and `duplicate: true`. Mail stayed at 1.2 with three messages. `env.reset` advanced PatentDesk to 7.0, cleared its queue and left the entire Mail inbox response unchanged. |
| Grant false | The allowed account changed to `other`. Reapplying the event produced a distinct epoch-7 message. [Router rejected](receipts.json#L5638) it with `recipient_not_authorized`. Source 7.2 recorded rejected, alert unread. The receiver response still matched the pre-attempt inbox exactly. |
| Unknown or conflicting outcome | [App-only fault injection](../tests/business.test.cjs#L421) produced `unknown`, `stop_run: true` and `RECONCILE_DELIVERY` on repeat. Stop and compare source and receiver receipts before further action. This is a simulated transport failure. No distributed rollback or recipient confirmation is claimed. An incompatible Mail release was not exercised in this pair. |

## 3. Environment dataset coverage and provenance

The [monthly report](corpus-coverage.md) and [source manifest](../fixtures/corpus-manifest.json) cover 2025-01-01 through 2026-12-31 inclusive in America/New_York. The audit passed with no errors, 24/24 months, 450 distinct dates from 2025-01-01 to 2026-12-22, 1,367 facts, 453 replay events and zero submitted exclusions. December 23–31 have no observed facts. This is Environment coverage. Task-specific pre-session history is outside this delivery.

- `fixtures/seed-full.json` has 270 public cases across 80 three-character CPC classes (150 maintenance, 90 prosecution, 30 recent publications) plus five synthetic private cases. The 1,842,433-byte JSON loaded with one stdio `env.load_seed` at `2026-12-31T12:00:00-05:00`. Core counted 275 searchable cases plus 31 figure parents. All 31 assets were ready, using 670,028 of 1,048,576 bytes and 31 of 64 slots. The 30 public sheets hold 270 crops. The remaining asset is synthetic.
- The [audit](../scripts/audit-corpus.cjs) normalizes `facts[].at` using [Eastern dates](../src/calendar.cjs), excludes projections and out-of-window facts, deduplicates by patent ID and source event ID, then counts unique dates across sources. Grouping this same set by `source_id` yields 1,237 USPTO facts on 449 dates, 123 Prior-Art Bench facts on 67 dates and seven authored facts on five dates. Replay counts use unique `event_id` and `at` separately. [The report](corpus-coverage.md#monthly-coverage) explains excluded earlier history and monthly source gaps.
- Seed SHA-256 is `0c7dbc7d7aeceb7312d357662e24397b17499e62faeec5f642a1596c42fc8b5e`. Manifest SHA-256 is `d805e8f16d7a982b510b6c38e375abbd0db45835b00cc7e29c9db7dbeac15cb1`. Count CPC classes by taking the union of `cpc_codes[].slice(0,3)` across `real_public` patents. The [real MCP test](../tests/runtime.test.cjs) verifies import, overlapping filters, drawings, pinpoints and null dates.
- [Patent Mechanics Prior-Art Bench v1](https://huggingface.co/datasets/patentmechanics/prior-art-bench-v1/tree/856ada40cd3db8b32ce35a5f9900d79d6b12f6ca) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its first-action family labels are mapped to simulated grounds and excerpts ranked by overlap. Original examiner letters, exact cited family member and actual examined claim versions are unverified. The 10 closed public cases without a recorded mailing retain null mailing and due dates and generate no OA or citation replay. Human visual and redistribution review remains pending, including small drawing labels. Core reported `automated_pass: true` and `submission_ready: false`.

<a id="verification"></a>

## 4. Reproducible clean-environment verification log

These checks cover the PatentDesk 1.0.0 package in this commit against PALE 1.6.0 and Mail 1.3.0 at merge base `a5d737b532bbe3713d831ac755a0a163953011ff`, with proposal baseline `019a4f1`. Run from the repository root using Node 22.22.2 and npm 10.9.7. The shared verifier copies both Apps into a fresh registry. No private Host or external credentials are required.

```sh
npm ci
export PALE_BROWSER_CHANNEL=chrome
```

For bundled Chromium, run `npx playwright install chromium` and leave `PALE_BROWSER_CHANNEL` unset. Run the checks in the table below. For manual inspection, start the public Web Host separately.

```sh
node runtime/web/server.cjs --registry apps/patentdesk/registry.json --app patentdesk --run docket --profile sandbox
```

For manual inspection open the Host's single-use access link. The default fixture starts with the private docket. The capture script creates its own Host, imports the full snapshot for workflows 1–3, then loads the minimal fixture for isolated private decisions. Regenerating the evidence replaces the implementation PNGs and log. The dated reference is preserved.

| Command | Observed result on 2026-12-27 (UTC) |
| --- | --- |
| `npm --prefix apps/patentdesk run audit:corpus` | Passed, `errors: []`, no missing months. |
| `npm --prefix apps/patentdesk test` | 30/30 business tests passed, including full chronological replay. |
| `npm --prefix apps/patentdesk run example` | Exit 0. A new citation blocked previously valid coverage and queued a notice. The example reserved $860. |
| `npm --prefix apps/patentdesk run integration` | 4/4 real stdio tests passed, including both Mail grants, retry/reset and full-seed import. |
| `node apps/patentdesk/tests/browser.cjs` | PASS browser, eight routes, conflict recovery, filing, archive and authorization. |
| `node apps/patentdesk/scripts/capture-evidence.cjs` | PASS 42 frames, real receiver view and independent state checks. |
| `npm run contracts:check` | Passed. CloudEvents and receiver-owned payload copies matched. |
| `npm run app:verify -- --app apps/patentdesk --with examples/apps/mail` | `passed: true`, 52/52 checks and both standalone stages passed. |
| `npm test` | 22/22 public runtime stages passed, including the business Web Host. |

`git diff --exit-code a5d737b532bbe3713d831ac755a0a163953011ff HEAD -- runtime examples/apps/mail package.json package-lock.json` found no differences. Candidate and pinned base therefore use the same validator code and Mail package. Independent reviewer selection and execution on a separate checkout remain outstanding. The contributor's automated checks do not establish human workflow acceptance, production deployment or a model-agent benchmark result.
