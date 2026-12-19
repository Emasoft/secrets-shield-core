---
trdd-id: L3MWJYOE
title: Issue 17 leave a token already masked by more than half alone
column: design
status: tasked
created: 2026-12-19T15:08:39+0100
updated: 2026-12-19T15:08:39+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T15:08:39+0100
---

# Issue 17 leave a token already masked by more than half alone

Owner answer 2026-12-19: design and build. Source: GitHub issue 17 (filed by the janitor, quoting the owner: a token truncated or ellipsed over 50 percent of its length counts as already redacted). Full design draft by a worker: design_dev/issue17-design-draft.md (gitignored, probe table, tests, mutation checks). Proposal: one predicate alreadyMasked(value) next to PLACEHOLDER in core/patterns.ts, two one-line guards (applyRuleFrom and looksSecret). Mask runs: ellipsis char, dots 3+, stars 3+, x or X 4+, bullet 3+. Masked only when 2*M > L and no visible segment on its own matches a provider rule (complete-key guard). Not solved: ellipsis and three dots after a visible prefix cannot reach 50 percent by character count; option B (family-length table) needs an owner ruling. False-negative risks listed in the draft. 11 tests in core/tests/already-masked.test.ts and 7 mutation checks. Not started: code, tests.

## Approval log

- 2026-12-19T15:08:39+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
