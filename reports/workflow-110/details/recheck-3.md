# Which findings of four earlier reviews still exist (recheck 3)

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

Program: `recheck-3.ts` (same folder). Its output: `recheck-3.out.txt` (one line per input: times shown / times in the input, and whether the JSON stayed whole). Copies: NEW `NEW`, BEFORE `BEFORE`, V050, V040. NEW and BEFORE gave the same result on all 216 input lines.

## Look at first: leaks that V040 hides and that are still there

Both are written down already. Both come with V040 breaking the JSON where it hid.

- **5242-S1**: `["sshpass -p DBPW=",<8 digits>,"y"]` (also the docker login and `x;PW=` forms). The number shows in NEW, BEFORE, V050; V040 hides it. docs/API.md (JSON-on-a-line bullet), card item 19, copies-hunted-with-their-signs (1).
- **5242-S2**: `{"command":"sshpass -p DBPW=<v>","lat":<v>}`, `<v>` a number with a point. The copy shows (list form: both places); V040 hides one or both. copies-hunted-with-their-signs (1), (2).

## Counts

35 items: repaired 24, recorded 5, open 3, not reproduced 1, not checked 2.

## Open (named in none of the three places)

| id | input | result | severity |
|---|---|---|---|
| 3370-F7d | `docker login PW:<v>; ` line end `machine h login u PW <v>; x` | the `;` behind the docker line is lost with the copy (NEW, BEFORE, V050). Without the netrc line it stays. V040 keeps it and shows the netrc value | hidden_too_much |
| 3370-F5.rJ (added by this recheck) | `{"b":"machine h login u PW <v>&\"<v>"}` | the netrc password is cut at the quote: the second part shows through rJ, rT, rD in all four. With the review's first member (`"a":"KN=\"<v>&\\\"<v>\""`) rT, rD and redactBlocks hide the copy and rJ still shows the part; same with `;\`, `}"`, `,"` | leak_old |
| 4345-3b (added by this recheck) | `["PW=", <11 digits>, "x"]`, a blank before the number; also 16 digits | shows through r, rT, rJ in all four. Without the blank BEFORE hides it. docs/API.md says such a number becomes a marker | leak_old |

Searched for the three: `netrc`, `machine`, `semicolon` in KNOWN-MISSES.md, the card and docs/API.md; the entries inline-value-cut-at-terminator and tool-argument-list do not name these forms.

## All items

rT = redactText, rJ = redactJsonLine, rD = redactDeep, rA = redactAnsi, r = redact. AT = the commit the review read. `<v>` a made-up value; PW, TK the words for a pass word and a token; KN the usual name of an API key.

| id | status | severity | what the runs showed | recorded in |
|---|---|---|---|---|
| 5242-S1 | recorded | leak_new | JSON whole now (AT broke it); number 1/1 | see above |
| 5242-S2 | recorded | leak_new | JSON whole now; copy shows: member 1/2, list 2/2 (V040 0/2, 1/2). echo form 0/2; bare number 1/2 (V040 2/2) | see above |
| 3370-F1 curl -u, colon | repaired | leak_new | AT 1/2, BEFORE 0/2, V040 0/2; five forms, seven functions | |
| 3370-F2 token or mark in the curl user | repaired | leak_old | AT 1/1, BEFORE 0/1, V040 1/1 | |
| 3370-F3 copy at the end of a JSON string | repaired | leak_new | rT, rD, rJ 0/2: both inputs, two lines, 12 line-end forms with three values each; AT 1/2. redactAll on serialized JSON shows 1/2 in the two one-line inputs (V040 2/2); docs/API.md says not to give it that | |
| 3370-F4 quadratic search | repaired | speed | CPU ms, median of 3, 120/240/480/960 kB: NEW 44/63/123/244, BEFORE 37/58/107/233, V050 36/52/103/201, V040 22/38/79/158. AT 120/240 kB: 242/983 | |
| 3370-F5 copy with two kinds of sign | repaired | leak_new | through rT, BEFORE 0/2 for the six sign pairs in netrc, config set and URL query. A URL query through rJ shows the part behind the sign in all four | rest-of-an-unquoted-value-behind-a-sign (URL form) |
| 3370-F5.rJ | open | leak_old | see above | |
| 3370-F6 inner document broken | repaired | broken_output | AT BROKEN, BEFORE ok, V040 ok, V050 BROKEN | |
| 3370-F7a two blocks | repaired | leak_new | AT 1/2, BEFORE 0/2 | |
| 3370-F7b second run hides more | recorded | leak_old | r on the serialized line: BEFORE and NEW show `<v>` on run 1 and hide it on run 2, as AT. rT is stable and hides it. V040 shows it | card item 1 |
| 3370-F7c link code loses its start | recorded | other | lost in NEW, BEFORE, V050; V040 keeps it (and shows a fresh value) | card item 2, docs/API.md |
| 3370-F7d `;` goes with a copy | open | hidden_too_much | see above | |
| 3370-F8a sentence: strong copies are hidden | repaired | other | the review's input: BEFORE 0/2, AT 1/2. The sentence is still too wide, see F5.rJ | |
| 3370-F8b sentence: numbers in URL, netrc, config set | repaired | other | by reading: part (2) of the entry names them | copies-hunted-with-their-signs |
| 3370-F8c sentence (3), option inside option | not_reproduced | other | my form shows the value 2/2 in all four; the review could not confirm it either | copies-hunted-with-their-signs (3) |
| 3370-F8d two code comments | repaired | other | by search: neither comment nor the two constants are in core/patterns.ts | |
| 3370-F8e two commit message sentences | not_checked | other | a commit message is not changed; the faults behind them are F1 and F4, both repaired | |
| 0892-B1 old mark switches joining off | repaired | leak_new | rT, rD: AT 1/1, BEFORE 0/1. The two link inputs reproduce with the line written with `\/` and `\u001B`. r on the serialized line shows `<v>` in all four, V040 too | |
| 0892-B2 tool quote and link | repaired | leak_new | BEFORE 0/1 in all nine forms; AT shows eight | |
| 0892-B3 rJ breaks an inner document | repaired | broken_output | AT BROKEN in six forms, BEFORE whole and hidden | |
| 0892-B4 cut file name shows a key | repaired | leak_new | BEFORE hides the key in all eight rows (AT shows it). With a made-up tail the tail alone stays, as in V040 | card item 11 (the price: file names are hidden) |
| 0892-F1 API.md: code behind a tool password | repaired | other | sentence rewritten; title, written link, BEL link and ST link behave as it says | |
| 0892-F2 API.md: redactAnsi keeps codes | repaired | other | sentence rewritten; real codes are kept. A code written as text inside the quotes is masked with the value (V040 keeps it and shows the value); docs/API.md says a code there goes with it and that redactAnsi does not help with written escapes | docs/API.md |
| 0892-F3 API.md grammar | repaired | other | by reading: "The first: ... The second: ..." | |
| 0892-F4 API.md openaiKey48 sentence | repaired | other | the sentence is gone (search); the file name is hidden in all four | card item 11 |
| 0892-F5 wholeLength not every join | not_checked | broken_output | hideBoth is not exported; not run | card item 7 |
| 4345-1 copies visible after a kept quote | repaired | leak_new | r, rT, redactBlocks, rA, rD: 0/2 for 4 value shapes in 4 forms; AT 1/2. rJ on a whole document shows the copy (1/2), as the review says for a whole document; for the dotted shape V040 and V050 throw there and BEFORE returns the line | prop-refused-shapes, docs/API.md (refused lines are returned) |
| 4345-2 quote parity of a command | repaired | leak_new | 20 forms: AT 1/1, BEFORE 0/1. The review's `curl -H` input, as written: the cookie hex AT 1/1, BEFORE 0/1 | |
| 4345-2b token in the comment of that input | recorded | leak_old | shows in all four and at the review's baseline 90aa3caa, so "old hides both" was not seen. Cause: the quoted value ends with a line end; without it all hide it | card item 13 (whitespace at an end) |
| 4345-3 number behind a cookie string | repaired | leak_new | no blank: BEFORE 0/1 and whole in r, rT, redactBlocks, rJ; rA masks it and the text is no JSON (V040 too). With a blank it shows in all four (object form: docs/API.md, a number as the value of a member) | |
| 4345-3b list with a blank | open | leak_old | see above | |
| 4345-4 U+FFFF removed | repaired | leak_new | AT shows the whole token and changes on run 2; BEFORE leaves the text unchanged, as V040 | |
| 4345-5 rA masks less | repaired | other | BEFORE rA hides the bare hex; r shows it in all four (it has no name) | |
| 4345-6 older rJ throw | repaired | broken_output | AT, V050, V040 throw; BEFORE 0/1 and whole. docs/API.md still has the 0.5.0 sentence on one line kind that breaks; its 0.6.0 bullets say it is repaired, as the run shows | |

## Limits

- Inputs are rebuilt from the reviews; not every named form was built ("NAME" of 3370-F2 is taken literally).
- Never seen failing at the reviewed commit, so their 0/2 or "ok" on BEFORE is no evidence of a repair: the config set rows of 3370-F5, the `;\` URL query of F5 through rT, the forms e and g of F6, the two 0892-B1 link inputs in plain JSON encoding, the rT form of 3370-F7b, the BEL-link older form of 0892-B2.
- The machine was under heavy load; speed figures are CPU time and vary between runs.
- Rule breaches of this worker: two scratch files were written outside the told folder, `recheck3-probe.ts` and `recheck3-3370.txt` (made-up values only in the first, counts in the second); files were also made or changed with a heredoc, `cp` and python, not only the file tools. Nothing was deleted.
- `recheck-3-probe.ts` is an emptied scratch file; `recheck-3-at/` holds five exported commits (the four read and 90aa3caa).
