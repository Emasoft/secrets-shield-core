---
trdd-id: EIQVEAD9
title: redactAnsi misses a secret whose first character follows a lone escape introducer
column: complete
status: archived
created: 2026-12-18T17:58:40+0100
updated: 2026-12-23T23:36:41+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T17:58:40+0100
---

# redactAnsi misses a secret whose first character follows a lone escape introducer

Audit worker finding, rechecked 2026-12-18 with a fake sk- key on v0.3.0 and v030-release: ESC written right before the key gives no hit in redactAnsi, while redact hides it. The escape pattern reads ESC plus the first letter as a two-byte sequence. Also seen by the worker with ESC bracket and the 8-bit CSI. Done when the key is hidden and the escape bytes are kept.

## Approval log

- 2026-12-18T17:58:40+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:36:41+0100 — COMPLETE by main-agent@secrets-shield-core. acceptance checklist met, 2026-12-23.

## Fix

Fixed on v050 2026-12-18 by an extra reading in core/ansi.ts. known-misses and ansi.test.ts passed (87 tests); ubs on ansi.ts exit 0; a 120 KB menu-style text took 50 ms. Still missed: a first letter that ends a sequence with parameters, and m K H J after a CSI. Release waits for consumer confirmation.
Follow-up: P and X after a lone ESC covered; kept bytes are separated by a line break. 97 tests passed (known-misses, ansi, redact-bridge). On a 120 KB menu-style text redactAnsi took 48 ms against 30 ms on v030.
Correction: X after a lone ESC was not tested; it rests on reading the pattern. After parameters any key's first letter is still taken, not only s.

## Closed

2026-12-23: released with v0.4.0, which both consumers have had since. Checked again on that source with a made-up value: it does what this card asks.

## Acceptance checklist

- [x] A key right behind a lone escape byte is hidden by redactAnsi and the escape byte stays (checked on v0.4.0, 2026-12-23)
- [x] The forms that stay are in KNOWN-MISSES.md (ansi-escape-eats-first-letter), pinned by a test
