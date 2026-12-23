---
trdd-id: 264LU2EZ
title: A zero-width or combining character inside a token hides it from the token rules
column: complete
status: archived
created: 2026-12-18T17:58:43+0100
updated: 2026-12-23T23:36:53+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T17:58:43+0100
---

# A zero-width or combining character inside a token hides it from the token rules

Audit worker finding, rechecked 2026-12-18 with a fake sk- key and U+200B on v0.3.0 and v030-release: redact gives no hit and the key stays visible. redactAnsi inherits it. The worker also saw it with U+0301, U+00A0, U+200C, U+200D, U+2060, U+00AD, TAB and CR. Done when a token split by an invisible character is hidden, or the shape is recorded in KNOWN-MISSES.md with a reason.

## Approval log

- 2026-12-18T17:58:43+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:36:53+0100 — COMPLETE by main-agent@secrets-shield-core. acceptance checklist met, 2026-12-23.

## Closed

2026-12-23: recorded in KNOWN-MISSES.md with its reason (invisible-character-splits-token), the second way this card names to finish it. No rule: the owner chose none beyond keys glued together on that day; this form was not named in the question.

## Acceptance checklist

- [x] The form is recorded in KNOWN-MISSES.md with a reason and a test
