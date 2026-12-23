---
trdd-id: L3MWJYOE
title: Issue 17 leave a token already masked by more than half alone
column: testing
status: tasked
created: 2026-12-19T15:08:39+0100
updated: 2026-12-23T04:11:07+0100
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
OWNER ANSWER 2026-12-19 (real user input via AskUserQuestion): version A (runs only) approved; the worker then found that a guard in applyRuleFrom would make three tests pinned as Hidden by decision, security first (owner, 2026-11-05) visible (gitlab token with 20 X, with 20 x, and a gitlab session value with 16 x), plus a pypi fixture of 50 x. The owner then chose A1: the over-half-masked rule applies only through looksSecret (assignment-like values); a provider token made of x runs stays hidden, no existing test changes. Option B (ellipsis and three dots, length table) not built. Draft claim corrected: the draft's expected-after table assumed an applyRuleFrom guard and omitted these pins. The probe behind the flip count was a hand-built probe, a minimum of 4, not the real tests.
- OWNER ANSWER 2026-12-22 (AskUserQuestion): 'Keep hiding them (Recommended)'. A key shortened with an ellipsis or three dots after a visible prefix stays hidden; no length table (option B is refused). Document it and close issue 17 once the change is released.
- 2026-12-22 (commits cc65b7a and 939771f, v0.5.0-rc3): the janitor found that rc2 left a complete password or AWS secret visible beside a longer mask run. The exemption is narrower now: a visible piece of 6 or more characters keeps the value hidden, except a placeholder and, under 16 characters without a digit, a prefix that ends in its joiner or a piece that holds a word such as test or fake. A run of x counts from 8, or from 4 when it stands apart. The threshold is the choice of the agent, not a ruling of the owner; two values pinned in already-masked.test.ts for ruling A1 were shortened from 8 to 4 visible characters. The owner is asked to confirm it before 0.5.0 becomes Latest.
- OWNER ANSWER 2026-12-22 (AskUserQuestion): 'Accept 6 characters (Recommended)'. The narrowed rule of rc3 is accepted for 0.5.0; the options 9 characters and the plain 50 percent rule were not chosen.
- Note to the owner answer above: the question named placeholders, prefixes and words like test. The full list of nine words (test, fake, example, dummy, sample, redacted, placeholder, mask, hidden) was shown to the owner only after the answer.
- 2026-12-23: 0.5.0-rc4 left a value visible beside a longer mask when it stood in a reference form (<v>, $(v), ${v}, $v, {{v}}, env(v), os.environ<v>, process.env.<v>, your-<v>), a complete provider key included; v0.4.0 hid it in most places. Cause: couldBeWhole took every form of PLACEHOLDER for a harmless piece, and nine of them take any content. Fixed in 321efdd: only the fixed words are exempt (PLACEHOLDER_WORD). rc4 is withdrawn. The exemption for reference forms was the reading of the agent; it was not put to the owner. v0.5.0-rc5 is published on d14e54a (redact_bridge.mjs sha256 20a463a96c0a0a8154accd4ae2f2a196386dd4c95c039824d8bd141c2697800b) and waits for the janitor and jev-auto-allow. Found by looking into a side figure of another check (324 of 2646 keys visible). Why the earlier checks missed it: none put a secret inside a reference beside a mask; the new comparison does (189695 random values, 0 visible that v0.4.0 hid, 4249 in rc4).
