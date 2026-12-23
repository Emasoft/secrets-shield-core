---
trdd-id: OCJGTOZM
title: Read the decoded strings of JSON that has text before it
column: refused
status: proposed
created: 2026-12-22T21:34:35+0100
updated: 2026-12-23T23:25:33+0100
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
- 2026-12-23, wider than the text above: measured on the source of 0.5.0-rc4. Not only text before the JSON matters. In a pretty-printed document, with text after the JSON and with two documents on a line, redactText and redactDeep leave visible every assignment behind a written backslash-n or backslash-t and every one whose value stands in escaped double quotes, whatever is before the name. redactJsonLine does so when it gets several lines at once, the form the janitor reported. v0.4.0 is the same. Pinned as json-string-not-decoded in KNOWN-MISSES.md. Two ways to fix it: decode the strings of every document jsonParts finds, also over several lines, or let the assignment rules of redact read a written line end as a line end and an escaped quote as a quote, which would help redact, redactAll and redactAnsi too. First card after 0.5.0 when the owner approves it.
- 2026-12-23: scan/scan.ts misses the same forms in .json files (0 of 5 planted files found, 5 of 5 as .jsonl; v0.4.0 the same), because it reads only .jsonl and .ndjson as JSON. A fix in redactText alone would not reach it, so the fix has to cover the plain passes or the scanner too.
- 2026-12-23T23:25:33+0100 — REFUSED by main-agent@secrets-shield-core (min-approval-requirement: user). offered to the owner on 2026-12-23 and not chosen.

## Owner answer

2026-12-23 (AskUserQuestion, several answers possible, which new hiding rules may I add for 0.6.0): the owner chose only 'Keys glued together'. This rule was offered in the same question and not chosen, so it is not built. The limit stays documented in KNOWN-MISSES.md.
