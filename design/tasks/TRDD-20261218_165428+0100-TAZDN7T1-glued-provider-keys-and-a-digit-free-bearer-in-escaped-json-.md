---
trdd-id: TAZDN7T1
title: Glued provider keys and a digit-free bearer in escaped JSON stay visible
column: todo
status: tasked
created: 2026-12-18T16:54:28+0100
updated: 2026-12-18T16:54:28+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T16:54:28+0100
---

# Glued provider keys and a digit-free bearer in escaped JSON stay visible

Probed 2026-12-18 with fake values on v030-release. An sk- or hf_ key glued to a letter or underscore stays visible through redact, redactJsonLine, redactAll and redactAnsi. A digit-free bearer in escaped JSON stays visible through redact, redactAll and redactAnsi. Done when each shape is hidden, a test pins it, and each consumer has confirmed the output change.

## Approval log

- 2026-12-18T16:54:28+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
