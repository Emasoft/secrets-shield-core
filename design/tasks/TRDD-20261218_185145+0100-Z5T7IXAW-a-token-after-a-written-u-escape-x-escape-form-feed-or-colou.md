---
trdd-id: Z5T7IXAW
title: A token after a written u-escape, x-escape, form feed or colour code stays visible
column: todo
status: tasked
created: 2026-12-18T18:51:45+0100
updated: 2026-12-18T18:51:45+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T18:51:45+0100
---

# A token after a written u-escape, x-escape, form feed or colour code stays visible

Probed 2026-12-18 on v050 with a fake GitHub token: redact shows it right after a written u0026, u003d, u001b colour code, x1b colour code or backslash-f. The escape run of TRDD-3NELS1QH reads only backslash-n, r, t and percent escapes. Done when these forms are hidden and the known-defect test is turned into a passing one.

## Approval log

- 2026-12-18T18:51:45+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
