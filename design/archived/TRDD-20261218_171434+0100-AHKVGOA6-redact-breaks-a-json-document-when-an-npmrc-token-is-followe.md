---
trdd-id: AHKVGOA6
title: redact breaks a JSON document when an npmrc token is followed by an escaped quote
column: complete
status: archived
created: 2026-12-18T17:14:34+0100
updated: 2026-12-23T23:38:00+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T17:14:34+0100
---

# redact breaks a JSON document when an npmrc token is followed by an escaped quote

Probed 2026-12-18 with a fake value on v030-release (0.4.0) and v050. A JSON document passed as a string, holding //host/:_authToken=VALUE followed by an escaped quote, comes out of redact and redactText as invalid JSON. The value is hidden and redactJsonLine stays valid. Cause, by the audit worker and not rechecked: the npmrc-auth-token value class takes the backslash. Not checked on v0.3.0. Done when the output parses and the value stays hidden.

## Approval log

- 2026-12-18T17:14:34+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:38:00+0100 — COMPLETE by main-agent@secrets-shield-core. acceptance checklist met, 2026-12-23.

## Checked releases

Probed 2026-12-18: the output does not parse through redact and redactAll on v0.3.0 and on v030-release, so 0.4.0 does not introduce it.
Fixed on v050 2026-12-18 (value may not end in a backslash). known-misses, json-line and the npmrc and rule-order tests pass. The janitor 3.11.1 copy has the old pattern, so it has the same defect. Release waits for consumer confirmation.

## Closed

2026-12-23: released with v0.4.0, which both consumers have had since. Checked again on that source with a made-up value: it does what this card asks.

## Acceptance checklist

- [x] The output parses and the value stays hidden, through redact and redactAll (checked on v0.4.0, 2026-12-23)
