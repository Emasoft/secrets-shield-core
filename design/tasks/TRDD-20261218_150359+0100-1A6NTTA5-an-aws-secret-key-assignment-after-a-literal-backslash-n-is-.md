---
trdd-id: 1A6NTTA5
title: An AWS secret key assignment after a literal backslash-n is left visible
column: todo
status: tasked
created: 2026-12-18T15:03:59+0100
updated: 2026-12-18T15:03:59+0100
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
