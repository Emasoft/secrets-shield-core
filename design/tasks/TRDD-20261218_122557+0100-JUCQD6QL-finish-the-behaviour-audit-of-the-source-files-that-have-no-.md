---
trdd-id: JUCQD6QL
title: Finish the behaviour audit of the source files that have no report
column: dev
status: tasked
created: 2026-12-18T12:25:57+0100
updated: 2026-12-18T14:05:53+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: audit
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T12:25:57+0100
---

# Finish the behaviour audit of the source files that have no report

Only 4 of 27 source files under core and scan have an audit report (core/rows.ts, core/rules/ai.ts, core/rules/key-material.ts, core/redact_bridge.ts). The other 23, core/patterns.ts among them, have none. The free model pool of llm-ext was not working on the last retry. No retry is scheduled.

## Approval log

- 2026-12-18T12:25:57+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Retry 2026-12-18

A retry of the folder scan with the free profile is running as background job b1vrey44q over 27 files of v050. It replaces the earlier line saying no retry is scheduled.
The folder retry stopped at its 1200 s command limit with reports for 21 files. Across both runs five files have none, which are core/ansi.ts, core/cards.ts, core/known.ts, core/patterns.ts and scan/jsonl.ts. A file by file run on these five was started the same day. The findings of the existing reports are being checked.
