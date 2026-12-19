---
trdd-id: TM1YY5VW
title: Release decision for v0.4.0 waits on the owner
column: human_review
status: tasked
created: 2026-12-19T02:38:23+0100
updated: 2026-12-19T02:42:42+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: audit
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T02:38:23+0100
---

# Release decision for v0.4.0 waits on the owner

## Approval log

- 2026-12-19T02:38:23+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Owner decisions

Publish: push v050 to Emasoft/secrets-shield-core, tag v0.4.0, public release, after a full test run that passes. Name the commit when approving. Nothing is published.
Ships with it: after a colour code, password= values, URL passwords and bearer values stay visible through redact; other misses in KNOWN-MISSES.md stay and the list may be incomplete; design cards and history become public; README compatibility promise is broken; parts of the docs are unverified; main-checkout uncommitted edits are left out and never compared; issues 7, 16 and 17 stay open.
jev-auto-allow installs the latest GitHub release with no pin, so a normal release reaches its users without their choosing. It asks for a pre-release to test from GitHub. Recommended: publish as a pre-release first.
Questions: issue 17 (leave a more-than-half-masked token alone, which needs a code change, or always hide its beginning; both versions came via the janitor); CX4BL2Q0 (may JSON-lines callers pick extra passes, secrets always hidden); C5VCXD6H (keep hiding after an empty bearer or unclosed key header; stopping could show part of a key); issue 16; which project installs.
jev-auto-allow reports: on its tool-output path, any change without a new JANITOR-REDACTED mark makes it pass the whole output unredacted. Read of redact_bridge.ts, not an exhaustive test: with its call (op jsonl, no passes, empty homes) only the secret rules change text, and they write marks; the home rewrite, which writes no mark, needs non-empty homes. It also reports its 0.3.6 strips terminal codes and reruns jsonl; its claim that this covers password, URL and bearer gaps rests on one unsaved local run.
History going public has not been searched for private paths since earlier commits and was never secret-scanned; do both before any push. Issue 16 question: may numbers and drawn-line characters that the assignment rule hides stay readable (card PINs would show again), or stay hidden.
