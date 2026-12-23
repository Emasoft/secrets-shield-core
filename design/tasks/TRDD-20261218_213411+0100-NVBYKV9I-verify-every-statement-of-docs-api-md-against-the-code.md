---
trdd-id: NVBYKV9I
title: Verify every statement of docs/API.md against the code
column: todo
status: tasked
created: 2026-12-18T21:34:11+0100
updated: 2026-12-23T01:32:01+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: docs
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T21:34:11+0100
---

# Verify every statement of docs/API.md against the code

The check of 2026-12-18 was partial: it recorded false statements but no verified ones (reports_dev/cheap-worker/20261218_210503+0100-doc-claims-rev3-partial.md). Also: open miss cards TAZDN7T1, 264LU2EZ, EIQVEAD9, Z5T7IXAW, ZY42VOQ1, CMR518ZG, LYDQNS0T have no KNOWN-MISSES.md entry found by their ids, while docs/API.md says what is left visible is listed there. Done when each statement has a verdict with a code line and the list is complete.

## Approval log

- 2026-12-18T21:34:11+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Progress

KNOWN-MISSES.md entries added for TAZDN7T1, 264LU2EZ, EIQVEAD9, Z5T7IXAW, ZY42VOQ1, LYDQNS0T. Still missing: CMR518ZG (no known-defect test). API.md statement verdicts not started.
CMR518ZG now has a known-defect test and a KNOWN-MISSES.md entry. API.md statement verdicts not started.
Lines 1-60 verified 2026-12-18 (71 true, 3 false and fixed, 11 not checked), report reports_dev/cheap-worker/20261218_215738+0100-api-verify-001-060.md. The range cost 338k subagent tokens; lines 61-344 and the README claims are not verified.
2026-12-19: docs/API.md lines 61-130 checked against the code (worker report): 57 true, 5 false (fixed), 10 not checked; redactAnsi body not read. Lines 131-344 and the README claims are still unverified.
2026-12-19: lines 131-230 checked (worker report): 65 true, 7 false (5 fixed; 2 about the test-only vault variable left out of the docs on purpose), 7 not checked. Lines 231-344 and the README are still unverified.
2026-12-19: rows 147 and 154 are now worded as defaults, so all 7 false rows of lines 131-230 are fixed; this replaces the note above that two were left out.
2026-12-19: lines 231-344 checked (worker report): 79 true, 4 false (fixed), 0 not checked. All of docs/API.md has had one pass; rows marked not checked or unread in the three earlier reports remain. README claims are next.
2026-12-19: README checked by the main agent against the code, the vendoring script and the release list; one omission fixed (core/rules/ai.ts in Source layout). Not rechecked: redactAnsi timing numbers, the CPV rule number, the bridge byte-for-byte run.
2026-12-19 correction: the README was only partly checked. Compared with code: source layout, vendoring script, test setup, v0.3.0 release assets, and the redactAnsi behaviour sentences (read of core/ansi.ts). Not compared: the other module descriptions, the compatibility and bridge sentences, timing figures, the CPV rule number.
- 2026-12-23: checked by running the statements, not by reading, on the source of rc4 (942f363). 454 checks hold: 324 on the functions of core/ (redact and its siblings, the assignment, cookie, tool, mask and terminal code rules, redactAnsi, the passes, cards, email, home and known values), 58 on the bridge, the scanner, the vault, release and restore in a temp folder, 72 on counts, constants, rule forms, scan options and vendoring options. Four more came out different, each through the check and not the document: two counted the 12 levels from the string (they count from the root, so a string inside 13 arrays is still read), one used a session value under 40 characters, one used an example that the tool output had shown redacted. Found in the document and fixed (b4eb439): 21 exports without an entry, the vague limit of a bare session name, the values of rowKept without a meaning. No statement was false. tools/tests/api-doc.test.ts keeps the list of exports complete. Not run here, resting on existing tests or not checked: linear time, the timing figures of redactAnsi, the byte comparison of the node build, the large-file lane, the terminal guard of restore.ts, the cookie forms and rules without a check of their own, and the one-line descriptions of the scan internals beyond the ones named.
