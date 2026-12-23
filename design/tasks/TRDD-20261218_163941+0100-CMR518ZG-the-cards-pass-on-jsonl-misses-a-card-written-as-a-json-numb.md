---
trdd-id: CMR518ZG
title: The cards pass on jsonl misses a card written as a JSON number
column: testing
status: tasked
created: 2026-12-18T16:39:41+0100
updated: 2026-12-23T18:54:22+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T16:39:41+0100
---

# The cards pass on jsonl misses a card written as a JSON number

With passes naming cards, op jsonl reads string values only, so a card number stored as a JSON number stays visible. Probed 2026-12-18 on v050 with a test card number. docs/API.md records the limit. Done when the number is hidden with the line still valid JSON.

## Approval log

- 2026-12-18T16:39:41+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T18:54:16+0100 — column → testing by main-agent@secrets-shield-core. fixed on branch v060, waits for the release of 0.6.0

## Test

Known-defect test card-as-json-number added in core/tests/known-misses.test.ts (1496d82).

## Result

2026-12-23: the cards pass on op jsonl reads JSON numbers too, nested documents included; a card number comes back as a string with the marker. The known-miss entry card-as-json-number is gone.
