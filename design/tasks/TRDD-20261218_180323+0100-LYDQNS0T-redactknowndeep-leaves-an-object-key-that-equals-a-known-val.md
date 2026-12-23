---
trdd-id: LYDQNS0T
title: redactKnownDeep leaves an object key that equals a known value
column: testing
status: tasked
created: 2026-12-18T18:03:23+0100
updated: 2026-12-23T18:54:20+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T18:03:23+0100
---

# redactKnownDeep leaves an object key that equals a known value

Audit worker finding, 2026-12-18: redactKnownDeep masks a known value in values and leaves it when it is an object key. No production caller: known.ts is not wired. Done when a key equal to a known value is masked, or the limit is documented in docs/API.md.

## Approval log

- 2026-12-18T18:03:23+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T18:54:14+0100 — column → testing by main-agent@secrets-shield-core. fixed on branch v060, waits for the release of 0.6.0

## Result

2026-12-23: documented in docs/API.md and not changed: redactKnownDeep promises that the value keeps its shape, and a rewritten key would break the caller that reads the result by its keys.
