---
trdd-id: V6AGQ5DC
title: Half a link code stays as text when an unquoted value ends at it
column: backburner
status: tasked
created: 2026-12-23T12:05:00+0100
updated: 2026-12-23T12:30:18+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-23T12:05:00+0100
---

# Half a link code stays as text when an unquoted value ends at it

When an unquoted assignment value ends at a link code (ESC ] 8 ;; address BEL), redact, redactText, redactDeep and redactJsonLine hide the ESC byte with the value and leave the rest of the code as text. v0.4.0, 0.5.0-rc5 and rc6 do the same; no part of the value shows, and redactAnsi and redactText on a line of JSON keep the code whole. A colour code in that place is kept or dropped whole. Named in docs/API.md. Not for 0.5.0. Done when the link code is whole behind the marker, with a password inside its address still hidden.

## Approval log

- 2026-12-23T12:05:00+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23: a second form, old too: https://<link code>...user@host. The URL password rule takes the address of the link code and its closing BEL into the password, so an open link code is left. Fix both together.
