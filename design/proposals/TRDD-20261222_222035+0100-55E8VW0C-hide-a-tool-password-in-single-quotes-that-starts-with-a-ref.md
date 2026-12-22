---
trdd-id: 55E8VW0C
title: Hide a tool password in single quotes that starts with a reference sign
column: proposal
status: proposed
created: 2026-12-22T22:20:35+0100
updated: 2026-12-22T23:28:59+0100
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

## Notes

- 2026-12-22, correction: the ruling of the owner covers single quotes only. Tested on the published versions with sshpass -p, docker login -p and mysql --password=: in single quotes after -p v0.4.0, rc1, rc2 and rc3 show the password, and --password= with single quotes hides it when it starts with $. The escaped form (\$ummer24) is hidden by rc1 and rc2 and visible in v0.4.0 and since rc3. DECISION (agent): it is postponed with this card, because in a string (echo "sshpass -p \$PASS" > run.sh) the same text is a variable of the written script.
- Correction to the note above: behind mysql --password= in single quotes the forms with %, { and < are hidden, the form with $ is visible, in v0.4.0, rc3 and ad4df9d.
