---
trdd-id: Q1TE8HH4
title: Context-based judgement of hex strings and stored secrets, vault removal API (issue 19)
column: backburner
status: tasked
created: 2026-12-19T12:16:21+0100
updated: 2026-12-19T12:20:29+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: feature
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T12:16:21+0100
---

# Context-based judgement of hex strings and stored secrets, vault removal API (issue 19)

Relayed by the jev-auto-allow session, quoted as relayed; CONFIRMED by the owner 2026-12-19 (see the Approval log): 'recognizing a git hash should be part of the secrets-shield-core abilities. as the ability to understand from the context if that hash is used as a git hash. the lenght of the hex string can be an hint, that must be confirmed by the context. also any hex string or string in general must be evaluated not only from the length and the formatting, but also by the context in which is declared and used. And if the string is found as already in the redacted secrets sqlite database of secrets-shield-core, it does not mean that is a secret. It depends on the context. A stringlike "password" can be found in the db, but it doesn't mean that it is actually a secret. Could be a label or a comment, or a innocent placeholder. only the context can determine that. Also if an error was made and a wrong string was redacted and stored on the sqlite db, it should not condemn that string to be wrongly recognized as a secret forever. the secrets-shield-core library must have a system to remove wrongly redacted secrets from the sqlite db, so an agent can use that to fix a false positive caused by that.' Three requirements: (1) git hash recognition by context; (2) strings judged by context, a DB hit is a hint; (3) an agent-usable way to remove a wrongly stored string from the vault. GitHub issue 19. Checked 2026-12-19: no rule reports a bare 40-hex id outside the gitlab session window; Removal: scan/vault.ts already has remove(uuid) and a CLI delete (read 2026-12-19; restore.ts is human-only and the only reader of a value besides byUuid()); the live hook marks carry no id (only scan --redact markers do); NOT checked: re-hiding by the found map across runs. Rule: shared API, ask the janitor and jev-auto-allow before any change; the owner must confirm the wording first.

## Approval log

- 2026-12-19T12:16:21+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
OWNER CONFIRMATION 2026-12-19 (the user typed this in the main session; the directive above IS theirs). Verbatim addendum: 'This is also why redacted secrets have an unique id. so they can be restored by scanning the files for that specific redaction placeholder with the id and restore the original value from all those files that were wrongly redacted to remove that specific string. this should be auomated and the agent must only use a function of the secrets-shield-core library to do it.' Fourth requirement: one library function, used by an agent, that takes a redaction id (or the value), scans the files for that specific placeholder id, restores the original value in all those files, and removes the string from the vault so it is not condemned for ever. Needs design: existing scan/restore.ts and vault.ts first, then ask the janitor and jev-auto-allow before any API change (shared API).
