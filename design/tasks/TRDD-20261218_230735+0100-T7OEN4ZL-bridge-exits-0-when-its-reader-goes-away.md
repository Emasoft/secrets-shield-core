---
trdd-id: T7OEN4ZL
title: Bridge exits 0 when its reader goes away
column: todo
status: tasked
created: 2026-12-18T23:07:35+0100
updated: 2026-12-18T23:07:35+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T23:07:35+0100
---

# Bridge exits 0 when its reader goes away

Probed 2026-12-18 on v050: after the reader cancelled stdout the bridge exited 0 with empty stderr. The write callback in core/redact_bridge.ts ignores its error. Lost output was not observed directly. Done when a failed write gives a non-zero exit, with a test.

## Approval log

- 2026-12-18T23:07:35+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
