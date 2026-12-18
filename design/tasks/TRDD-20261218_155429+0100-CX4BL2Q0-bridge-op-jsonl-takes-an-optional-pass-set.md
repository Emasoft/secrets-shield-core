---
trdd-id: CX4BL2Q0
title: Bridge op jsonl takes an optional pass set
column: dev
status: tasked
created: 2026-12-18T15:54:29+0100
updated: 2026-12-18T16:14:26+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T15:54:29+0100
---

# Bridge op jsonl takes an optional pass set

Asked by the janitor session so a consumer can leave out the home rewrite. Not implemented.

Design. passes absent keeps today's behaviour. With passes, the secrets pass stays redactJsonLine as a whole, because it judges a value with its key and hides known copies, and the other named passes run on the decoded strings after it. A test must show a password that only its key identifies stays hidden with passes set.

Open point. jsonl ignores passes today, so a caller already sending it would see a change.

## Approval log

- 2026-12-18T15:54:29+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T16:03:09+0100 — column → dev by main-agent@secrets-shield-core.

## Design cases

If passes lacks secrets, redactJsonLine does not run and only the named passes run on the decoded strings, as the caller asked. Text that is not JSON gets redactJsonLine first when secrets is named, then the other named passes on the whole string. When passes is absent the present code path stays as it is.
Correction 2026-12-18: the secrets pass (redactJsonLine) always runs for op jsonl, whatever passes holds. This replaces the sentence above about passes without secrets. Reason: a caller that sends passes today gets secrets hidden, and must keep getting them hidden.
