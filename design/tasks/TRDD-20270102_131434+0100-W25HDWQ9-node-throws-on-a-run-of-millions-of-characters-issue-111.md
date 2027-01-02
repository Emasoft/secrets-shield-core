---
trdd-id: W25HDWQ9
title: Node throws on a run of millions of characters, issue 111
column: todo
status: tasked
created: 2027-01-02T13:14:34+0100
updated: 2027-01-02T13:15:34+0100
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
