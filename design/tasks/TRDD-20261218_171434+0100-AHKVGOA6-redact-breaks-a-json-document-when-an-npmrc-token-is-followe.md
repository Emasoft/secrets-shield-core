---
trdd-id: AHKVGOA6
title: redact breaks a JSON document when an npmrc token is followed by an escaped quote
column: todo
status: tasked
created: 2026-12-18T17:14:34+0100
updated: 2026-12-18T17:58:49+0100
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

## Checked releases

Probed 2026-12-18: the output does not parse through redact and redactAll on v0.3.0 and on v030-release, so 0.4.0 does not introduce it.
