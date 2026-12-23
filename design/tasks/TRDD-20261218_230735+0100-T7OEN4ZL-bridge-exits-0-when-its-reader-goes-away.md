---
trdd-id: T7OEN4ZL
title: Bridge exits 0 when its reader goes away
column: testing
status: tasked
created: 2026-12-18T23:07:35+0100
updated: 2026-12-23T18:54:18+0100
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
- 2026-12-23T18:54:12+0100 — column → testing by main-agent@secrets-shield-core. fixed on branch v060, waits for the release of 0.6.0

## Result

2026-12-23: a response that cannot be written ends the bridge with exit 3, under node always, under bun only when the reader was gone before the write (bun 1.3.14 reports a reader that leaves in the middle as success). Test in core/tests/redact-bridge.test.ts.
