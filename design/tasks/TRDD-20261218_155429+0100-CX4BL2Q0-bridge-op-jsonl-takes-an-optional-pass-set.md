---
trdd-id: CX4BL2Q0
title: Bridge op jsonl takes an optional pass set
column: human_review
status: tasked
created: 2026-12-18T15:54:29+0100
updated: 2026-12-18T16:51:20+0100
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

Asked by the janitor session so a consumer can leave out the home rewrite. Implemented in 42e6839 on branch v050, not released.

Design. passes absent keeps today's behaviour. With passes, the secrets pass stays redactJsonLine as a whole, because it judges a value with its key and hides known copies, and the other named passes run on the decoded strings after it. A test must show a password that only its key identifies stays hidden with passes set.

Compatibility. Released builds ignore passes on jsonl, so a caller already sending it will see a change. The one janitor caller sends none, by the janitor session.

## Approval log

- 2026-12-18T15:54:29+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T16:03:09+0100 — column → dev by main-agent@secrets-shield-core.

## Design cases

redactJsonLine runs first whatever passes holds. The other named passes then run on the decoded strings, or on the whole string when the text is not JSON. When passes is absent the present code path stays as it is.
Correction 2026-12-18: the secrets pass (redactJsonLine) always runs for op jsonl, whatever passes holds. This holds also when passes leaves secrets out. Reason: a caller that sends passes today gets secrets hidden, and must keep getting them hidden.
