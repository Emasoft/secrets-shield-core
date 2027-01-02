---
trdd-id: HKCU31H4
title: Conflicts of the merges of 2027-01-02, and what was not merged
column: complete
status: archived
created: 2027-01-02T13:14:34+0100
updated: 2027-01-02T13:17:48+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: infra
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2027-01-02T13:14:34+0100
---

# Conflicts of the merges of 2027-01-02, and what was not merged

Order of the owner, 2027-01-02 (verbatim): "check everything and add to git what is important and discard what is outdated. merge what you can merge." and "report conflicts as TRDD issues".

## Approval log

- 2027-01-02T13:14:34+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2027-01-02T13:17:48+0100 — COMPLETE by main-agent@secrets-shield-core. archived as complete (from column dev).

## Merged

- `v041` (v0.4.4) into `v050`: d09186f0 and e649b135. 12 files were in conflict: KNOWN-MISSES.md, README.md, core/ansi.ts, core/escape.ts, core/patterns.ts, core/pipeline.ts, three test files, docs/API.md, package.json and scan/version.ts. Settled: the code of `v050` stays, because it has its own form of the repairs of 0.4.1 to 0.4.3; the package files, the README and the neutral wording come from `next`. Checked: the code without comments is the same as at 832b6f55, apart from scan/scan.ts, which is that of 0.4.4, and the new core/index.ts. Suite on a clean clone of e649b135: 2,013 pass, 0 fail (macOS, bun 1.3.14); tsc clean; UBS 0 critical; the scanner gate shows its one known line; gitleaks clean.
- `v050` into `next`: 0e01aba5. Four files were in conflict: KNOWN-MISSES.md, core/email.ts, core/patterns.ts and core/pipeline.ts. In each, `next` had changed a line beside the same wording, so its own version stays. The tree of `next` did not change.
- v0.4.4 into `main`: pull request #112, 310c5d27. No conflict. The tree is that of v0.4.4 plus CLAUDE.md, which points to `next`.

## Not merged, with the reason

- `wip-110` (c938f4b8): the first form of #110. Two glued texts showed a value there that `next` hides. Its repaired form is on `next`. The branch stays on GitHub only because tools/checks/reviews/README.md names the commit.
- Local branches that were never pushed: `issue7-step2` (2 commits) and `v060` (5) hold early forms of rules that are on `v050` and `next` under other commits; `next` (1, 00515aae) holds check programs that were saved under tools/checks/; `main` (6) holds reports that are in reports/sonnet-worker/, entries of .gitignore and state files of a local tool. Nothing of them was pushed.
- The uncommitted change in the old main checkout, 8 files on the code of 0.3.0: an early form of the mid-line rule, saved as reports/migration/main-checkout-uncommitted-against-v0.3.0.patch.

## What was read before the local folder goes

- 8,318 files outside .janitor/ and node_modules/ were compared by content with everything that GitHub holds: 1,560 contents were not there. Of these, 215 reports and old probe programs were read whole by seven readers, and so were 1,108 findings of the automatic turn reviews: all that were marked as blockers, and of the 2,877 marked as should-fix the 946 that name the code or a leak. What they found that no card named is in 4W9L14BF, items 25 to 29, and in secrets-shield-core#113. Not read: raw outputs and logs (.txt, .json, .log, .out), changed copies of the library, and the drafts of release pages that are published.

## Open conflict

None. One text still differs on purpose: the reason in the entry glued-key of KNOWN-MISSES.md is an open defect on `v050` and a chosen limit on `next`.

## Acceptance

- [x] v041 is merged into v050, v050 into next, and the released v0.4.4 into main
- [x] Each conflict is settled and named here
- [x] What was not merged is named here with its reason
- [x] The suite passes on the merged v050 and next
