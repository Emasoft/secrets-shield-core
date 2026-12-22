---
trdd-id: OCJGTOZM
title: Read the decoded strings of JSON that has text before it
column: proposal
status: proposed
created: 2026-12-22T21:34:35+0100
updated: 2026-12-22T21:34:35+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: user
assignee: main-agent@secrets-shield-core
approved: false
---

# Read the decoded strings of JSON that has text before it

On a line such as 12:{...} or [INFO] {...} redactText leaves password=<v> and token: <v> visible when they follow an escaped newline inside a JSON string (v0.4.0 and v0.5.0, docs/API.md names it). jsonParts in core/patterns.ts now finds the JSON of such a line, so readJsonLines could walk its strings. It hides more, so the owner decides. Found 2026-12-22, not for 0.5.0.

## Approval log
