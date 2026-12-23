---
trdd-id: 766GA4RD
title: An SSH public key or a Bearer value directly behind a run of mask characters stays readable
column: cancelled
status: archived
created: 2026-12-23T16:32:52+0100
updated: 2026-12-23T23:34:31+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-23T16:32:52+0100
---

# An SSH public key or a Bearer value directly behind a run of mask characters stays readable

Reported by the janitor in its comparison of 0.5.0-rc6 on 2026-12-23, not reproduced here yet: a run of x directly before an SSH public key or a Bearer value keeps the value readable, as in v0.4.0. For provider keys the janitor saw the same form hidden in rc6, at one run length, the key length plus 8.

After 0.5.0. First reproduce both forms, then decide whether an SSH public key is a secret at all: a public key is not, so the Bearer value is the part that matters. A new rule needs the approval of the owner.

## Approval log

- 2026-12-23T16:32:52+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:34:31+0100 — CANCELLED by main-agent@secrets-shield-core. documented, no new rule.

## Closed

2026-12-23: stays visible as in v0.4.0 and is named in the entry glued-key of KNOWN-MISSES.md. A rule for it would be a new one, and the owner chose none beyond keys glued together; this form was not named in the question.
