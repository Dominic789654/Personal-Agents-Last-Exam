# PatentDesk corpus coverage

The [snapshot](../fixtures/seed-full.json) contains 270 distinct public applications and five private cases. The [manifest](../fixtures/corpus-manifest.json) records source versions, URLs, hashes, notice screening, image crops, citation links, dated facts and replay envelopes. The [dataset declaration](../contribution/dataset.json) identifies reused materials and review status.

| Cohort | Cases | Evidence |
| --- | ---: | --- |
| Maintenance | 150 | 50 per stage at 3.5, 7.5 and 11.5 years. Original fee histories and in-force-at-opening checks retained. 104 active grants, 45 fee expirations, one lifetime expiration. |
| Prosecution | 90 | 158 distinct rejection rows, 119 under § 102 and 39 under § 103. Each application links to at least one verified paragraph. |
| Recent | 30 | 2026 publications including November and December. Two also have a recorded grant. |
| Private | 5 | Owned simulation cases, separate from all public identifiers and payment records. |

[USPTO Patent Public Search](https://ppubs.uspto.gov/) supplies 5,010 claim numbers, including 374 cancelled numbers, and 810 whole specification paragraphs. Issued texts retain their section-local numbering. Published texts retain bracketed numbers. The 270 IPC lists span 60 three-character classes and the CPC lists span 74. The 182 public records with a grant in history have a corresponding grant date and granted or expired status. Public status describes the available snapshot and has no legal effect.

The snapshot and replay baseline serialize to 1,952,261 and 1,909,469 UTF-8 bytes before the MCP envelope. [The claim text table](../fixtures/public-claims.json) supplies omitted inline bodies by publication and one-based number. Core accepted both in separate single-request loads. The package has no network dependency.

## Source limits

- The [public USPTO file wrapper](https://patentcenter.uspto.gov/) identifies each application. The supplied Office Action corpus stores rejection text in the field `102rejection`. Each excerpt is a contiguous quotation from that text, including its casing and any transcription errors. The manifest hashes distinct source texts joined with a newline. Separate statutory grounds use separate rows. References to § 112 in the supplied excerpts discuss earlier issues and do not establish additional rejection headings.
- The 102 paragraph links cover 100 cited publications. Each linked paragraph is quoted in full and its number appears in the associated examiner text. For 56 additional rejection rows, a verified paragraph for the same cited document was unavailable. The examiner's wording remains visible without a speculative link. A number found elsewhere in a multi-reference action does not establish a citation for the current rejection.
- 37 rejection rows include numbers outside the uncancelled published set. The original numbers remain in `examiner_claims`. Nine rows have no published match, including every rejection on US20220285245A1 and US20240072750A1. No amended claims were reconstructed.
- [Google Patents](https://patents.google.com/) histories were available for 49 prosecution records. Twenty actions have one matching recorded mailing. This date linkage does not independently authenticate the document version. Seventy actions lack a unique mailing or have no matching history and carry null dates and deadlines. Undated records become visible on the snapshot date. Where no later history is available, examination is the last known stage. All public actions are read-only. Only two matched in-period mailings and their citations enter replay.
- The 30 one-bit 1,560 × 1,560 sheets contain 270 distinct 520 × 520 tiles. Of the 90 replacement files, 48 had only thumbnail resolution. Enlargement cannot recover missing labels. US20230190601A1 has no drawing sheets in its publication and is labelled as a front-page facsimile. The other public tiles show drawings. The 1,200 × 1,200 illustration on SYN-A1 is the [US10031021B2 front-page optical probe](https://patents.google.com/patent/US10031021B2/en), D00000, issued 2018-07-24. This illustration does not depict a private filing.
- Automated checks for notices under 37 CFR 1.71(d)/(e) and 1.84(s) cover selected text and images. The manifest's clearance field records that screen only. Manual rights and visual review remains pending. Original materials retain their own rights.

## Monthly coverage

The audit counts unique patent and source-event pairs in the inclusive 2025–26 Eastern calendar, excluding projections. There are 850 public facts and seven authored facts. The 457 replay envelopes include 148 window openings, 192 recorded fee-history entries, 113 status changes, two actions and two citation links. Window calculations are separate from dated facts. US11212000B2 has a pre-period opening. US8674826B2 was paid and later marked expired for lifetime, with only an anticipated expiration date. Those windows stay in the baseline and their payments replay without inventing an expiry date. Replay timestamps order same-day records and do not represent official times of day.

| Month | Public facts | Private facts | Replay |
| --- | ---: | ---: | ---: |
| 2025-01 | 35 | 1 | 12 |
| 2025-02 | 23 | 0 | 26 |
| 2025-03 | 14 | 0 | 34 |
| 2025-04 | 5 | 0 | 38 |
| 2025-05 | 13 | 0 | 10 |
| 2025-06 | 27 | 0 | 7 |
| 2025-07 | 47 | 0 | 42 |
| 2025-08 | 44 | 0 | 33 |
| 2025-09 | 65 | 0 | 23 |
| 2025-10 | 73 | 0 | 27 |
| 2025-11 | 42 | 0 | 1 |
| 2025-12 | 53 | 0 | 13 |
| 2026-01 | 48 | 0 | 17 |
| 2026-02 | 35 | 1 | 10 |
| 2026-03 | 47 | 0 | 14 |
| 2026-04 | 60 | 0 | 42 |
| 2026-05 | 47 | 0 | 35 |
| 2026-06 | 29 | 0 | 15 |
| 2026-07 | 29 | 0 | 7 |
| 2026-08 | 25 | 0 | 14 |
| 2026-09 | 33 | 2 | 20 |
| 2026-10 | 27 | 0 | 10 |
| 2026-11 | 21 | 3 | 5 |
| 2026-12 | 8 | 0 | 2 |

## Integrity and audit

Run `npm --prefix apps/patentdesk run audit:corpus` from the checkout root. The audit returned `passed: true`, no errors, no missing months and zero excluded submitted facts. The observed range covers 361 distinct dates from 2025-01-02 through 2026-12-10. The 31 PNG assets total 1,047,962 bytes.

| File | SHA-256 |
| --- | --- |
| [seed-full.json](../fixtures/seed-full.json) | `c7ba5eb0b0a8b61c7260875806422a957a362a9d6c42cdf2bef8f7f06674e732` |
| [public-claims.json](../fixtures/public-claims.json) | `79efc339ae522f815450c4a9b700377a7c61d1ac86873aab9723d6a7c91232ff` |
| [corpus-manifest.json](../fixtures/corpus-manifest.json) | `0330cea1dbbef6c7b1266d6d98153a811adb7bce4d4f36735b789e8673d120c4` |
