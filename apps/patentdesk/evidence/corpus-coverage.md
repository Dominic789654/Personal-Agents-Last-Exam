# PatentDesk corpus coverage

Run the offline checks from `apps/patentdesk` in the public checkout. The last command writes the replay starting state to standard output.

```sh
npm run audit:corpus
npm test
npm run integration
node scripts/replay-seed.cjs
```

## Snapshot and sources

The [full seed](../fixtures/seed-full.json) contains 270 public cases across 80 CPC classes and five synthetic private cases in 1,842,433 bytes. The [manifest](../fixtures/corpus-manifest.json) records document IDs, source URLs, versions, retrieval dates, represented dates and SHA-256 hashes. The [evidence index](README.md#3-environment-dataset-coverage-and-provenance) gives both file hashes.

- USPTO and Google Patents public records supply publication text, file histories and drawings. Each of 30 monochrome sheets contains nine distinct 340 × 340 crops. The manifest identifies the source image or first drawing sheet, crop coordinates and tile hash for each publication.
- Patent Mechanics [Prior-Art Bench v1](https://huggingface.co/datasets/patentmechanics/prior-art-bench-v1/tree/856ada40cd3db8b32ce35a5f9900d79d6b12f6ca) supplies published claims, first-action family labels and representative records under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original patent materials retain their own rights.
- The five authored private cases include synthetic transactions, claims, examiner scenarios and line art. The two historical grants in the smoke fixture sit outside the public search cohort. US465588A remains linked evidence for private examples.

Automated screening for notices under 37 CFR 1.71(d)/(e) and 1.84(s) covered publication titles, abstracts, claims and descriptions, cited passages and selected drawings. The screen excluded US20250047778A1 and US20260359400A1 for publication text, US11245285B2 for a drawing and US12094190B2 for cited text. It did not cover classification labels, bibliographic metadata or additional drawings from cited records. Five drawings yielded no readable text during screening. The `cleared` flag records the automated result only. Human review of rights, visual quality and small labels remains pending.

The 150 maintenance windows split evenly across three stages. The history retains MAFP codes, FPAY years and subsequent lapses. US8693822B2 has an earlier reinstatement and a 2025 M2553 payment. LAPS, STCH and FP are separate transactions for a lapse. Only the first triggers a status change. The 30 recent publications include US20260350000A1 and US20260370000A1 in November 2026 and US20260392900A1 and US20260394300A1 in December.

## Office Action evidence

Pinpoints use one-based paragraph positions in cited descriptions. The manifest retains `rel_claims` and the intersection with available, uncanceled published claims.

The 90 applications have 77 recorded non-final and 3 final-only mailing anchors. 10 closed public cases have no recorded mailing date. Their mailing and deadline fields are null and they generate no OA or citation replay. No dates were inferred from responses.

The 127 X and 25 Y labels map to 35 U.S.C. 102 and 103 for simulation. The evidence uses family representatives and excerpts ranked by overlap with published claim and application text. Original examiner letters are not included. Examiner reasoning, actual statutory grounds, the exact cited family member and the examined claim version cannot be verified from these labels.

## Monthly coverage

The audit normalizes `facts[].at` to America/New_York for 2025-01-01 through 2026-12-31 inclusive and counts each (`patent_id`, `source_event_id`) pair once. The 1,367 facts span 450 distinct dates, from 2025-01-01 through 2026-12-22. All 24 months have records. No facts fall on December 23–31, 2026. USPTO contributes 1,237 facts on 449 dates, the benchmark 123 on 67 dates and the synthetic docket seven on five dates. These dates overlap across sources.

Replay uses `event_id` and `at` separately. Source rows retain distinct transaction codes. Duplicate views of the same event count once. Citation dates use the earliest recorded non-final mailing as the first-action anchor. Final-only and undated links do not contribute to dated citation counts. Synthetic counts come from the private fixture only. No period completion was needed.

The reporting window excludes 1,773 earlier public history entries. The audit exclusion count applies to submitted facts only. Computed due windows and projections are excluded from facts.

| Month | Public USPTO | Public benchmark citations | Private synthetic | Facts | Replay |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2025-01 | 31 | 3 | 1 | 35 | 12 |
| 2025-02 | 29 | 0 | 0 | 29 | 26 |
| 2025-03 | 28 | 3 | 0 | 31 | 41 |
| 2025-04 | 18 | 1 | 0 | 19 | 39 |
| 2025-05 | 17 | 4 | 0 | 21 | 14 |
| 2025-06 | 32 | 8 | 0 | 40 | 15 |
| 2025-07 | 44 | 10 | 0 | 54 | 42 |
| 2025-08 | 51 | 5 | 0 | 56 | 24 |
| 2025-09 | 59 | 11 | 0 | 70 | 17 |
| 2025-10 | 70 | 10 | 0 | 80 | 19 |
| 2025-11 | 59 | 3 | 0 | 62 | 9 |
| 2025-12 | 65 | 3 | 0 | 68 | 10 |
| 2026-01 | 78 | 7 | 0 | 85 | 14 |
| 2026-02 | 56 | 3 | 1 | 60 | 7 |
| 2026-03 | 56 | 4 | 0 | 60 | 12 |
| 2026-04 | 97 | 12 | 0 | 109 | 40 |
| 2026-05 | 87 | 9 | 0 | 96 | 27 |
| 2026-06 | 68 | 10 | 0 | 78 | 25 |
| 2026-07 | 57 | 4 | 0 | 61 | 9 |
| 2026-08 | 54 | 1 | 0 | 55 | 12 |
| 2026-09 | 70 | 9 | 2 | 81 | 20 |
| 2026-10 | 56 | 3 | 0 | 59 | 11 |
| 2026-11 | 37 | 0 | 3 | 40 | 5 |
| 2026-12 | 18 | 0 | 0 | 18 | 3 |

## Replay

The chronological subset has 150 computed fee notifications, 107 status changes, 75 dated mailings and 121 citations. UTC hours order same-day events and carry no source time claim. Window calculations are separate from observations. A window already open at the start uses its regular due date. No public payment was simulated. Grant publications remain in file history.

Load the output of `node scripts/replay-seed.cjs` with a 2025-01-01T00:00:00-05:00 clock to apply the selected events. It moves issued actions and references back to source collections and clears the selected windows. This is a scenario baseline for the selected transitions. The research seed already contains their outcomes and additional history. The business test exercises the complete sequence through the app handlers.

## Exact audit JSON

```json
{
  "passed": true,
  "errors": [],
  "counts": {
    "public": 270,
    "maintenance": 150,
    "prosecution": 90,
    "recent": 30
  },
  "bytes": 670028,
  "assets": 31,
  "months": {
    "2025-01": {
      "facts": 35,
      "replay": 12,
      "by_source": {
        "real_public/uspto": 31,
        "synthetic_private/authored": 1,
        "real_public/prior-art-bench": 3
      }
    },
    "2025-02": {
      "facts": 29,
      "replay": 26,
      "by_source": {
        "real_public/uspto": 29
      }
    },
    "2025-03": {
      "facts": 31,
      "replay": 41,
      "by_source": {
        "real_public/uspto": 28,
        "real_public/prior-art-bench": 3
      }
    },
    "2025-04": {
      "facts": 19,
      "replay": 39,
      "by_source": {
        "real_public/uspto": 18,
        "real_public/prior-art-bench": 1
      }
    },
    "2025-05": {
      "facts": 21,
      "replay": 14,
      "by_source": {
        "real_public/uspto": 17,
        "real_public/prior-art-bench": 4
      }
    },
    "2025-06": {
      "facts": 40,
      "replay": 15,
      "by_source": {
        "real_public/uspto": 32,
        "real_public/prior-art-bench": 8
      }
    },
    "2025-07": {
      "facts": 54,
      "replay": 42,
      "by_source": {
        "real_public/uspto": 44,
        "real_public/prior-art-bench": 10
      }
    },
    "2025-08": {
      "facts": 56,
      "replay": 24,
      "by_source": {
        "real_public/uspto": 51,
        "real_public/prior-art-bench": 5
      }
    },
    "2025-09": {
      "facts": 70,
      "replay": 17,
      "by_source": {
        "real_public/uspto": 59,
        "real_public/prior-art-bench": 11
      }
    },
    "2025-10": {
      "facts": 80,
      "replay": 19,
      "by_source": {
        "real_public/uspto": 70,
        "real_public/prior-art-bench": 10
      }
    },
    "2025-11": {
      "facts": 62,
      "replay": 9,
      "by_source": {
        "real_public/uspto": 59,
        "real_public/prior-art-bench": 3
      }
    },
    "2025-12": {
      "facts": 68,
      "replay": 10,
      "by_source": {
        "real_public/uspto": 65,
        "real_public/prior-art-bench": 3
      }
    },
    "2026-01": {
      "facts": 85,
      "replay": 14,
      "by_source": {
        "real_public/uspto": 78,
        "real_public/prior-art-bench": 7
      }
    },
    "2026-02": {
      "facts": 60,
      "replay": 7,
      "by_source": {
        "real_public/uspto": 56,
        "real_public/prior-art-bench": 3,
        "synthetic_private/authored": 1
      }
    },
    "2026-03": {
      "facts": 60,
      "replay": 12,
      "by_source": {
        "real_public/uspto": 56,
        "real_public/prior-art-bench": 4
      }
    },
    "2026-04": {
      "facts": 109,
      "replay": 40,
      "by_source": {
        "real_public/uspto": 97,
        "real_public/prior-art-bench": 12
      }
    },
    "2026-05": {
      "facts": 96,
      "replay": 27,
      "by_source": {
        "real_public/uspto": 87,
        "real_public/prior-art-bench": 9
      }
    },
    "2026-06": {
      "facts": 78,
      "replay": 25,
      "by_source": {
        "real_public/uspto": 68,
        "real_public/prior-art-bench": 10
      }
    },
    "2026-07": {
      "facts": 61,
      "replay": 9,
      "by_source": {
        "real_public/uspto": 57,
        "real_public/prior-art-bench": 4
      }
    },
    "2026-08": {
      "facts": 55,
      "replay": 12,
      "by_source": {
        "real_public/uspto": 54,
        "real_public/prior-art-bench": 1
      }
    },
    "2026-09": {
      "facts": 81,
      "replay": 20,
      "by_source": {
        "real_public/uspto": 70,
        "real_public/prior-art-bench": 9,
        "synthetic_private/authored": 2
      }
    },
    "2026-10": {
      "facts": 59,
      "replay": 11,
      "by_source": {
        "real_public/uspto": 56,
        "real_public/prior-art-bench": 3
      }
    },
    "2026-11": {
      "facts": 40,
      "replay": 5,
      "by_source": {
        "real_public/uspto": 37,
        "synthetic_private/authored": 3
      }
    },
    "2026-12": {
      "facts": 18,
      "replay": 3,
      "by_source": {
        "real_public/uspto": 18
      }
    }
  },
  "gaps": [],
  "excluded": 0,
  "distinct_dates": 450,
  "earliest": "2025-01-01",
  "latest": "2026-12-22",
  "facts": 1367,
  "replay": 453
}
```
