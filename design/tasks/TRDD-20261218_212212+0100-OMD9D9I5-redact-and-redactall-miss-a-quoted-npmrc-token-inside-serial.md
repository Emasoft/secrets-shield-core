---
trdd-id: OMD9D9I5
title: redact and redactAll miss a quoted npmrc token inside serialized JSON
column: testing
status: tasked
created: 2026-12-18T21:22:12+0100
updated: 2026-12-18T21:45:42+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T21:22:12+0100
---

# redact and redactAll miss a quoted npmrc token inside serialized JSON

Probed 2026-12-18 on v050 with a fake value: a serialized JSON document holding //host/:_authToken= and then the value in escaped quotes keeps the value visible through redact and redactAll; redactText and redactJsonLine hide it. Cause read from the pattern, not tested: the value starts at the backslash and stops at the quote. Done when both hide it and the output still parses.

## Approval log

- 2026-12-18T21:22:12+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Fix

Fixed on v050 in 1ae1e7d: the optional opening quote may be escaped. Cause: the value class started at the backslash and stopped at the quote, one character, under the 16-character minimum, so the rule did not match. known-misses, json-line and the npm and rule-order tests passed; full suite not run. Release waits for consumer confirmation.
