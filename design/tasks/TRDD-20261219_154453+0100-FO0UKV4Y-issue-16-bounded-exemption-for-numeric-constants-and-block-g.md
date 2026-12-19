---
trdd-id: FO0UKV4Y
title: Issue 16 bounded exemption for numeric constants and block-glyph bars
column: design
status: tasked
created: 2026-12-19T15:44:53+0100
updated: 2026-12-19T15:44:53+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T15:44:53+0100
---

# Issue 16 bounded exemption for numeric constants and block-glyph bars

Owner answer 2026-12-19: design first, no code until the owner approves. Source: GitHub issue 16 (janitor 410), constraint: the shield must not get weaker on a real secret. Full worker draft: design_dev/issue16-design-draft.md (gitignored; probe table, bounds, tests, mutation list). Recommended variant B: in looksSecret, unquoted path only: N1 grouped integer (length 9 or less, 3 significant digits or less), N2 one-dot decimal (same bounds), N3 product of two runs joined by * only (2 significant digits per operand), G1 bar of 1 or 2 block glyphs with one change point, G2 the exact ascending eighth-block ramp repeated 1 to 4 times; nothing for braille; quoted values and JSON stay hidden. Not proven against real janitor values (none were sent); janitor questions Q1 to Q3. Pre-existing gaps found by the probe (not caused by this issue, verified by the draft's probe and my read of looksSecret in core/patterns.ts): G-a a bare 1 to 7 digit value under a secret name is visible in every form including quoted and JSON (the digits-only test before the quoted branch); G-b an unquoted value under 6 characters is visible; G-c unquoted braille of 1 to 15 glyphs and 15 arbitrary block glyphs are visible, so the issue's requested test that braille of any length stays hidden fails for short unquoted braille. Open owner questions: operand cap 2 or 3, accept G2 (8 distinct glyphs), separate cards for G-a and G-c. Not started: code, tests.

## Approval log

- 2026-12-19T15:44:53+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
