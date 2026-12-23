---
trdd-id: C5VCXD6H
title: Audit findings on token boundaries, bearer line breaks and lone key headers
column: complete
status: archived
created: 2026-12-18T11:54:04+0100
updated: 2026-12-23T23:36:49+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T11:54:04+0100
---

# Audit findings on token boundaries, bearer line breaks and lone key headers

Found by a partial llm-ext audit on 2026-12-18 (4 of 27 source files got a report) and confirmed with fake values under Bun. v0.3.0 behaves the same, so none is new in 0.4.0. The janitor copy was not checked.

1. Leak. An sk- or hf_ token with a letter or underscore directly before the prefix is not hidden. The same token after a space is hidden. Rules in core/rules/ai.ts anchor on a leading word boundary. Removing it would over-hide words such as risk- and disk-, so the fix needs a design.
2. Over-hiding. An identifier two lines under an empty bearer authorization header is hidden (bearerToken in core/rules/key-material.ts lets the separator cross line breaks). Changing it shows more than today and needs the hide-all decision.
3. Over-hiding, possibly intended for truncated keys. Prose after a private-key header line with no end line is hidden to the end of the text.

Unchecked leads from the same audit, in core/redact_bridge.ts. A stdout write error may end with exit 0. The line split loop may cost more than linear time on large input.

Any fix changes output, so it needs a minor version and the consumers' confirmation.

## Approval log

- 2026-12-18T11:54:04+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T23:36:49+0100 — COMPLETE by main-agent@secrets-shield-core. acceptance checklist met, 2026-12-23.

## Further checks 2026-12-18

Finding 1 is narrower than stated. The glued sk- key is hidden after a secret name such as an API key assignment. It is visible in bare text and in a JSON value under an unrelated key. KNOWN-MISSES.md already records the same leading word boundary for tokens after backslash-n, percent-22 and backslash-t (TRDD-5VZTPXBJ) and for card numbers glued to a letter. No entry for tokens glued to a letter or underscore was found. Also confirmed: plain redact does not hide a digit-free bearer token inside an escaped JSON string, while redactJsonLine does. Same results on v0.3.0.
Audit still open. 23 of 27 source files have no report, core/patterns.ts among them. The retry on patterns.ts failed because no model of the llm-ext free profile was working. No retry is scheduled. Retry with llm-ext llm ask on that file once the free pool recovers.
A retry of the folder audit was started later the same day as background job b1vrey44q. See card JUCQD6QL.
Both bridge leads probed on v050. Line splitting: 2 MB took 1.0 s and 8 MB 2.5 s, so no more than linear growth was seen. Closed reader: the bridge exits 0 with an empty stderr, so lost output is not signalled; confirmed, not changed. Finding 1 is tracked by TRDD-TAZDN7T1. Findings 2 and 3 are over-hiding and stay under the hide-all ruling unless the user says otherwise.
Narrower reading of the probe above: the reader cancelled stdout and the bridge exited 0 with empty stderr; loss of output was not observed. The line-split timing covered one long line only, not many short lines. For review: should the over-hiding of findings 2 and 3 stay?

## Closed

2026-12-23: findings 2 and 3 (hiding too much after an empty Bearer header and an unclosed key header) stay, as decided on 2026-12-19. Finding 1 is the entry glued-key in KNOWN-MISSES.md. The exit code of the bridge is TRDD-T7OEN4ZL.

## Acceptance checklist

- [x] Finding 1 is recorded in KNOWN-MISSES.md (glued-key), findings 2 and 3 stay as decided
- [x] The two leads about the bridge were probed; the exit code has its own card, T7OEN4ZL
