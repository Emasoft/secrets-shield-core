---
trdd-id: 55E8VW0C
title: Hide a tool password in single quotes that starts with a reference sign
column: proposal
status: proposed
created: 2026-12-22T22:20:35+0100
updated: 2026-12-22T22:20:35+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: user
assignee: main-agent@secrets-shield-core
approved: false
---

# Hide a tool password in single quotes that starts with a reference sign

sshpass -p '$ummer24' stays visible, and so do passwords that start with %, { or <, also in single quotes or with the sign escaped (\$ummer24), where a shell reads no variable. toolContextHides in core/patterns.ts looks at the first character only. v0.4.0 and all release candidates of 0.5.0 show it. OWNER ANSWER 2026-12-22 (AskUserQuestion): 'After 0.5.0 (Recommended)'. The cost to judge then: a harmless '$VAR' in single quotes is hidden too.

## Approval log
