---
trdd-id: J6ONINF8
title: opt-in rule set for unlabeled long tokens (issue 7 step 4)
column: testing
status: tasked
created: 2026-12-19T16:15:25+0100
updated: 2026-12-22T14:08:01+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T16:15:25+0100
---

# opt-in rule set for unlabeled long tokens (issue 7 step 4)

Issue 7 request 4: an opt-in rule set that hides long unlabeled tokens (no name, no known prefix). Not built. Design questions for the owner: (1) opt-in switch name and default off, (2) minimum length and entropy bound, (3) which consumers enable it, (4) the number, bar and masked-run exemptions are unpushed local candidates (issues 16 and 17), and git-hash recognition is issue 19 design only; none is in force, so whether they must stay visible under this rule set is open. No code until the owner approves. Related: TRDD-ZY42VOQ1 (tool contexts, requests 2 and 3).

## Approval log

- 2026-12-19T16:15:25+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- OWNER ANSWER 2026-12-22 (AskUserQuestion): 'Build, off by default (Recommended)'. Use the three tests written in issue 7. No output changes unless a project turns the switch on.
- BUILT 2026-12-22 (commit 8e25596): core/unlabeled.ts, PassOptions secrets.unlabeled, bridge field unlabeled. Off by default; core/tests/unlabeled.test.ts (11 pass) checks that redact and redactAll without the option return the text unchanged. A git object id is left by context (core/git-hash.ts).
