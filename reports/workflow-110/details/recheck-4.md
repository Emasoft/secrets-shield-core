# Recheck 4: the fourth group of old reviews against today's code

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

Reviews: d997684b, 7569a6ff, 4ce3c25e, 06ba3574. Versions: NEW `NEW`, BEFORE `BEFORE`, V050 `V050`, V040 `V040`.

Short forms, so that no line here reads as a secret: PW is the word password, BEGINLINE the first line of a PEM private key (no END line follows), `<v>` a made-up value.

Program: `recheck-4.ts` (modes: none, `probe`, `entry`, `backtick`, `speed <VER>`, `long <VER> <fn> <n>`). Outputs: `recheck-4-light.txt`, `-probe.txt`, `-entry.txt`, `-backtick.txt`, `-speed-<VER>.txt`, `-long.txt`.

## Result

29 items (the 27 of the interrupted agent and two split off 4ce3c25e-Q2): 18 repaired, 8 recorded, 3 open, 0 not reproduced, 0 not checked. NEW and BEFORE gave the same verdict in all 219 rows that compared versions in the first light, probe and entry runs.

Controls: per version a bare value showed, a known token was hidden and the scanner made one stretch. The timing clock saw the expression the reviews blamed as slow (216 ms at 16,000 blanks, 860 ms at 32,000).

## Open

| id | what a run showed on NEW and BEFORE | other versions | severity |
|---|---|---|---|
| d997684b-F10 | `redact` run twice on a JSON object whose PW member is a string holding a list with BEGINLINE, beside a member `b`: the first marker changes from private-key to assignment and the second run counts 1 hit; the BEGIN line does not come back | V050 and V040 stay the same on the second run, but their first result does not parse | other |
| 4ce3c25e-Q2-gap | three lines: `db_PW` with a blank and `<v>` in single quotes; `mysql <v>`; `x=<v>`. Line 1 is hidden, the copies on lines 2 and 3 show. Without the blank all are hidden | V050 and V040 show all three lines | leak_old |
| 4ce3c25e-Q5 | KNOWN-MISSES `quoted-value-with-a-space` is partly false (below) | | other |

Q5 in detail:
- The entry says a value with a blank at its start or end stays visible behind sshpass with -p, and that 0.5.0 shows all these forms. With the blank at the END only it is hidden on NEW, BEFORE and V050. The claim holds for a blank at the start, and for option, call and operator at both ends.
- Its "Hidden instead" promises a hidden value with a digit between blanks in an assignment or JSON pair. These show in all four versions: `STORAGE_KEY` with a blank and 64 characters in quotes, as an assignment and as a JSON pair; `session` the same way as an assignment; a PW value with a blank in front that is a dotted name, holds a comma or ends in brackets.
- The sentences the review named in docs/API.md were not found there (searched for "blank inside" and "behind sshpass"); a value with a blank inside now stays, as the old sentence said.
- Proposal: narrow the two sentences of the entry. Text change only.

## Recorded

| id | still there | named in |
|---|---|---|
| d997684b-F4-low | a 9-character value with a tab or line end: the member is hidden, its raw and written copies show (V050, V040 show the member too); 15 characters: all hidden | KNOWN-MISSES `prop-refused-shapes` (copies of values under 10 characters) |
| d997684b-F7 | an object with BEGINLINE in one member and two more members does not parse after `redact` (all four) | docs/API.md line 52 |
| d997684b-F11 | a list on a line with other text: a string ending in PW and an equals sign, a number, a string. Bare marker, the brackets no longer parse. **V050 writes it in quotes and parses** | docs/API.md line 52; line 41 of the same file reads as promising quotes here |
| 4ce3c25e-Q2-path-file | a path, and a backticked file name, after a secret name are hidden (V050, V040 keep them), with or without the blank. For the backticked name a digit in it decides: without one it is kept | docs/API.md line 63 "Hidden on purpose". KNOWN-MISSES `inline-code-shape` says a backticked file name is left and does not say "without a digit" |
| 7569a6ff-B2 | a cookie value with an old marker glued behind it shows (all four); V040 hid it in a document inside a string and in a line with written codes (leak_new) | KNOWN-MISSES `cookie-value-partly-a-marker` |
| 7569a6ff-F1 | an extra marker behind an object in a string, 3 hits (V040: 1) | card item 8 |
| 7569a6ff-F3 | a raw line with link codes: 2 hits for 1 marker, the plain text 1 | card items 10 and 20 |
| 7569a6ff-F6 | with a link ended by ESC backslash, the text behind the value in the array is taken; the two-backslash form is repaired. V040 keeps it and shows the value | card item 9 |

## Repaired

| id | what the run showed on BEFORE |
|---|---|
| d997684b-F1 | `planRedaction` gives a plan, restore byte for byte, for all three inputs. The worker and the vault were not run |
| d997684b-F2 | `redact`, `redactText`, `redactAll`: linear up to 40,000 blanks (under 40 ms) |
| d997684b-F3 | 700,000 lines: `redact`, `redactDeep`, `redactBlocks` hide and do not throw. CPU 2.0 to 4.6 s, V050 0.5 to 0.65 s. 1,000,000 lines not run |
| d997684b-F4 | the copy holding both values is hidden (V050, V040 show part) |
| d997684b-F5 | no stretch holds the signs between the key and the card |
| d997684b-F6 | the block parses (V050, V040 do not) |
| d997684b-F8 | one marker, one hit, for all four inputs |
| d997684b-F9 | the result parses (V050, V040 do not) |
| 7569a6ff-B1 | the key is hidden in both strings, all forms |
| 7569a6ff-F2 | the count is 1 hit. The old marker is swallowed by the new one; V040 keeps it on an encoded line |
| 7569a6ff-F4 | no copy of the key shows in any of the seven forms |
| 4ce3c25e-Q1 | the second value is hidden in all eight rows, five entry points. In the two-value row the other value shows in all four versions, as the review says the old code did |
| 4ce3c25e-Q2 | the other harmless texts of the review are kept, and the second line of the copy cases is kept |
| 4ce3c25e-Q3 | the second run is stable; the JSON line stays JSON with the value hidden |
| 4ce3c25e-Q4 | linear up to 32,000 blanks. The review's own shape now has no hit at this size, so a second shape with a hidden value beside the run was timed (10 ms) |
| 06ba3574-Major1 | linear up to 16,000 blanks in a key |
| 06ba3574-Minor2 | docs/API.md and the code comment both say at most 400 characters; 389 stays, 408 is hidden |
| 06ba3574-Minor3 | `core/tests/zz-probe.test.ts` is in none of the four copies |

## Notes on the run

- No tool call on the frozen copies was refused; KNOWN-MISSES.md was read in ranges.
- All entry headings of KNOWN-MISSES.md were listed; only the entries, and the parts of docs/API.md and the card, that bear on the findings were read or searched. "Named nowhere" for the open items rests on that.
- `recheck-4-before/` is a copy of `NEW/scan` beside the core of BEFORE, so that `planRedaction` of BEFORE could run.
- No summary was written into `reports/workflow-110`; this step wrote only into `reports_dev/workflow-110`.
