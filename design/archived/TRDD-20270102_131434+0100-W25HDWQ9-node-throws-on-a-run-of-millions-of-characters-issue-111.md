---
trdd-id: W25HDWQ9
title: Node throws on a run of millions of characters, issue 111
column: complete
status: archived
created: 2027-01-02T13:14:34+0100
updated: 2027-01-02T14:01:32+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2027-01-02T13:14:34+0100
---

# Node throws on a run of millions of characters, issue 111

secrets-shield-core#111. Under Node `redact` throws a RangeError (the other entry points were not measured one by one; they read a text with the same rules) on a text that holds one unbroken run of about 6 million characters behind a secret name or the first letters of a key. Nothing of the text is hidden then. 0.4.0 and 0.5.0 do it too. Bun does not.

## Approval log

- 2027-01-02T13:14:34+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2027-01-02T14:01:32+0100 — COMPLETE by main-agent@secrets-shield-core. archived as complete (from column todo).

## Measured on 2027-01-02, Node 26.15.1, redact on next

- 16 beginnings (secret name with and without a quote, sk-, hf_, Bearer, Basic, curl -u, a long flag, a connection string, a private key, a JSON member, a cookie, a token of three parts, a colour code, none) times 15 fillings, 8 million characters each: 17 of 240 throw. All fillings that throw are one unbroken run: one letter, hex, base64, or letters with dots, dashes, slashes and underscores. Words, lines, lines of base64, CSV, quotes, backslashes, colour codes, blanks and letters outside ASCII do not throw.
- A filling of two letters and one further character, 35 of them, behind six beginnings, all 210 run: it throws only with a letter, a digit or one of `_ - . / + = ~`, never with another sign.
- At 1 million characters none of the 240 texts throws.
- The errors come from the patterns in applyRuleFrom, propagates and looksSecret. Programs: tools/checks/0.6.0/long-run-heads.mjs and long-run-signs.mjs. Not measured: the other entry points, and the passes for cards, email, home paths and unlabeled tokens.

## Design

1. Nothing changes for a text that does not throw. Only when an entry point catches a RangeError, each run of more than 1,000,000 characters out of `A-Z a-z 0-9 + / _ . ~ -` is shortened to its first and last 65,536 characters with a stand-in between them, and the text is read once more.
2. The stand-in is 24 digits from 2 to 7 that the text does not hold: they fit into hex, base32, base64 and word values, so a rule reads over them.
3. Where the stand-in is still in the result, the whole run around it becomes one mark of the kind `unread-run`, and it counts as a hit, because callers use the original text when nothing was counted. Where it is gone, the run was hidden as a secret. WHY the whole run and not the middle: a credential that the cut divides would show one half.
4. In a JSON line the decoded strings are shortened (mapJsonStrings), never the raw line, so that it stays JSON. redactDeep and redactBlocks shorten each string.
5. redactAsText, redactJsonLineAsText and redactAll with keepsDocuments false keep throwing: the file scanner puts each hidden value into the vault, and a shortened run would be lost there.
6. A text that throws again is not tried a third time: the error goes to the caller, as today. docs/API.md has to say that the caller must withhold the text then.

## Values that must be reached, set before the work

1. Every text of the two programs works at 8 million characters through redact, redactText, redactJsonLine, redactDeep, redactBlocks, redactAnsi, redactAll and the bridge, under Node 20 and 26. 2. A made-up key in front of the run, behind it and across the cut never shows. 3. A JSON line stays JSON. 4. For texts under the limit the result is the same as before, byte for byte, on 100,000 generated texts. 5. A test under Node pins it (tools/tests/long-run.test.ts).

## Progress

2027-01-02: built in d4692432 (core/long-runs.ts). Differences from the design: `=` belongs to the characters of a run, because a run with it throws too, and the name of an assignment in front of the run stays; a long run beside a mark is marked as well, because a rule of fixed length can take a part of the stand-in; the opt-in pass for unlabeled tokens gets the second try too, because it threw on hex digits alone. The passes for cards, email and home paths did not throw on any of 54 texts.

## Acceptance

- [x] 320 texts of 9 million characters, ten ways in (redact, redactText, redactAll, with unlabeled, redactJsonLine with plain and with written slashes, JSON lines in redactText, redactDeep, redactBlocks, redactAnsi), Node 26: none throws, and no half of the four made-up keys shows, one of them across the cut (tools/checks/0.6.0/long-run-fix.mjs). Of the 64 that were tried on the code before, 15 threw; all 15 are read now
- [x] The bridge built for Node answers the same kind of text in the ops without a name, both, all, jsonl and ansi
- [x] A JSON line stays JSON
- [x] 100,000 generated texts of up to 9 pieces through 7 entry points: the same result as before; a planted difference was found
- [x] tools/tests/long-run.test.ts pins it under Node 26 and Node 20.20.2; the whole suite passes on a clean clone of d4692432: 2,132 pass, 0 fail
