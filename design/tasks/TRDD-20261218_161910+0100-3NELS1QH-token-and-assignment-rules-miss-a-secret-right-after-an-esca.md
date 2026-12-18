---
trdd-id: 3NELS1QH
title: Token and assignment rules miss a secret right after an escape such as backslash-n
column: testing
status: tasked
created: 2026-12-18T16:19:10+0100
updated: 2026-12-18T19:38:38+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T16:19:10+0100
---

# Token and assignment rules miss a secret right after an escape such as backslash-n

Fix owner in this library. Measured with fake values on branches v030-release (0.4.0) and v050: before 8fcc22d an AWS secret key assignment after a literal backslash-n stayed visible through redact and redactDeep (also in v0.3.0), and through redactJsonLine when text came before the JSON; a whole JSON line was already hidden by redactJsonLine. By the janitor session, plain-text scanning of a whole JSON line in a .json file misses it too. The janitor card TRDD-5VZTPXBJ (ai-maestro-janitor project) tracks the same defect for their copy. Since 8fcc22d a passing test in core/tests/known-misses.test.ts covers it. A fix changes output, so it needs each consumer confirmation before release (README Compatibility).

## Approval log

- 2026-12-18T16:19:10+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Failing shapes

These shapes were visible before 8fcc22d and are hidden since. Probed 2026-12-18 with a fake AWS key after a newline escape. redactJsonLine then hid it in a whole JSON line, nested once too, and misses it when text comes before the JSON. redact misses it after a literal backslash-n. A GitHub token after an escaped newline is missed by redact on serialized JSON and on a prefixed line. Done when each of these shapes is hidden and the known-defect test is turned into a positive test.

## Fix

Implemented 2026-12-18 on v050 (applyAfterEscapes in core/patterns.ts). The known-misses and escape-boundary test files pass. Still to do before done: compare the other test files with an unchanged copy, time 64, 256 and 512 KB on a quiet machine, count changed lines over the repository text files, and get each consumer confirmation before release.
Compared with an unchanged copy on 2026-12-18: pipeline, cookie-context and redact-bridge pass on both; the timing tests of patterns.test.ts pass on both when run alone; json-line had one control test that expected the old miss, updated in ae75a56. redact changed 0 lines over the 80 text files of the repository. Timings at 64, 256 and 512 KB are not measured.
Limit of the changed-line count: test fixtures are assembled at run time, so few literal tokens follow an escape in the repository files and the count could hardly report a change. A truncated token that a rule hides on its own is now hidden after a written escape too (bdf6a7e).
Rerun on the final code (bdf6a7e behaviour, the change itself is 8fcc22d): the comparison above covered only the 8fcc22d code. On the final code all 24 core test files and 3 scan test files ran one at a time; the only failures are 11 time or linearity limits in patterns.test.ts, at a load above 100.
