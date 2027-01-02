---
trdd-id: 1A6NTTA5
title: An AWS secret key assignment after a literal backslash-n is left visible
column: cancelled
status: archived
created: 2026-12-18T15:03:59+0100
updated: 2026-12-18T15:49:59+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T15:03:59+0100
---

# An AWS secret key assignment after a literal backslash-n is left visible

Confirmed with a fake value on v050 and on the 0.4.0 release branch. The assignment rule awsSecretKeyAssignment in core/rules/cloud.ts starts with a word boundary, so the n of a literal backslash-n before the name blocks the match. The same name after a space is hidden. KNOWN-MISSES.md records the same cause for other token rules (TRDD-5VZTPXBJ). The fix hides more than today, so it needs a new minor version.

## Approval log

- 2026-12-18T15:03:59+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T15:49:59+0100 — CANCELLED by main-agent@secrets-shield-core. Duplicate of the recorded defect TRDD-5VZTPXBJ.

## Scope check

Probed on v050 and on a copy of v0.3.0. Plain redact leaves the value visible after a literal backslash-n (two characters). redactJsonLine hides it in a JSON line with a real newline escape. So the leak is not new in 0.4.0. The leading word boundary as cause is inferred from the pattern and not yet tested with a changed rule. Related to TRDD-5VZTPXBJ escape-boundary in KNOWN-MISSES.md. Still to do, a KNOWN-MISSES entry or a fix with a test.
Correction. The earlier line saying redactJsonLine hides it is wrong, because that probe fed a real newline. Fed the same literal backslash-n, redact, redactJsonLine and redactDeep all leave the value visible, on v0.3.0 and on the 0.4.0 branch. redactAnsi was not probed. KNOWN-MISSES.md entry escape-boundary (TRDD-5VZTPXBJ) covers token rules with a leading word boundary and does not name this assignment rule in the lines read.

## Duplicate

This is already the recorded open defect TRDD-5VZTPXBJ escape-boundary. Its known-defect test in core/tests/known-misses.test.ts names awsSecretKeyAssignment. No separate work here.
