---
trdd-id: RNC29VI2
title: Gap bare 1 to 7 digit value under a secret name stays visible
column: cancelled
status: archived
created: 2026-12-19T15:46:56+0100
updated: 2026-12-23T23:25:48+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T15:46:56+0100
---

# Gap bare 1 to 7 digit value under a secret name stays visible

Found by the issue 16 design probe (worker probe, not run against the real tests; the first gap also by my read of looksSecret in core/patterns.ts line 196). Owner answer 2026-12-19: open a separate design card, no code until the owner approves the design. Source draft: design_dev/issue16-design-draft.md section 2. Not started.

## Approval log

- 2026-12-19T15:46:56+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:25:48+0100 — CANCELLED by main-agent@secrets-shield-core. owner answer 2026-12-23: Leave visible.

## Owner answer

2026-12-23 (AskUserQuestion, what should happen with the three kinds of short values): 'Leave visible (Recommended)'. They stay in KNOWN-MISSES.md and the card is closed without code.
