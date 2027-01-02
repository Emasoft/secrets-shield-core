# Recheck 2: the findings of three reviews, run again today

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

Reviews: A = c1b4f396 and e00e0906 (ids R1-), B = 1474769d (R2-), C = 290c585f (R3-).
Trees: NEW NEW, BEFORE BEFORE, V050, V040. Bun 1.3.14.

Short forms, so that no scanner takes an example for a secret: `PW` is the word password, `TK` the word token.
`r` redact, `rT` redactText, `rJL` redactJsonLine, `rD` redactDeep, `rB` redactBlocks, `rA` redactAnsi. "API" is docs/API.md with its line number.

## Result

- **New fault in NEW (NEW-1):** the pattern DOCKER_AUTH in core/credential-files.ts starts with `\\*`. On a text that holds the word auth and a long run of backslashes its time grows with the square of the run. BEFORE does not have it.
- NEW and BEFORE give the same verdict on all 66 fast cases (3 seeds; a planted difference was found). They differ in time (NEW-1).
- Open leak that an older tree hides and BEFORE shows: R1-1.5 (V050 hides it; V040 shows it).
- Other open leaks, shown by V040 too: R1-1.1t, R1-1.4e, R1-2.1, R1-2.2a, R3-noteA, X1.
- Open speed: NEW-1, R1-5.2.
- Today's V040 column agrees with each V040 result that the three reviews state for these inputs, which speaks for the rebuilt inputs. Rebuilt from text that a review file now shows as a marker: the third member of R1-1.2, the code shape of R2-3, R2-4 and R2-5.

"Repaired" means that BEFORE hides the value (or keeps the ordinary text) through the functions the finding names, and keeps JSON whole. For R1-1.1, 1.2, 1.3, 1.4a-c, 3.1, 4.2, 4.3, R2-3 and R2-7 no tree that I ran shows the review's fault through the named function (apart from older behaviour in the row), so it means only that BEFORE is clean on the input as rebuilt.

## Table

| id | status | kind | BEFORE (NEW the same unless said) | V050 | V040 | note, and where it is named |
|---|---|---|---|---|---|---|
| R1-1.1 | repaired | leak_new | written newline, CR, quotes, nested, array: hides | same | same | |
| R1-1.1t | open | leak_old | written tab: the copy in the other member SHOWS (rD, rJL); the document itself is hidden | same | same | Residue of 1.1. Neutral member name too. Not named. |
| R1-1.2 | repaired | leak_new | hides (rD, rJL), inner document whole | hides | hides | |
| R1-1.3 | repaired | leak_new | `<w>` hidden (rD, rJL), first member hidden too | `<w>` hidden, first member shows | as V050 | |
| R1-1.4 a,b,c | repaired | leak_new | hides (r) | hides | hides | |
| R1-1.4d | recorded | leak_old | `<v>` hidden, `<w>` SHOWS (r). Without the `<` hidden | same | same | API 51: behind `<` a quoted value with a comma does not count. |
| R1-1.4e | open | leak_old | SHOWS (r), also without the `f(` call | same | same | Not named. |
| R1-1.5 | open | leak_new | SHOWS (rT) | hides | SHOWS | Without the first line all four show it. Not named. |
| R1-2.1 | open | leak_old | rD SHOWS, rJL hides | same | same | Not named. |
| R1-2.2a | open | leak_old | `{name, value}`: rD SHOWS, rJL hides | same | same | Not named. |
| R1-2.2b | recorded | leak_old | array under the cookie name: rD SHOWS, rJL hides | same | same | API 21 (items of an array). Its words "as it does from redactJsonLine" are not true for this name. |
| R1-3.1 | repaired | broken_output | no hits, same object back, three forms of key | same | same | |
| R1-4.1 | recorded | hidden_too_much | rD hides 9 of 9 ordinary words under TK, pass, PW_s, credential; 0 under TK.ts | rD 0 | rD 0 | API 21. CJK sentence and file-name checksum are kept; 6-letter word and version are hidden. |
| R1-4.2 | repaired | hidden_too_much | three forms kept | kept | kept | |
| R1-4.3 | repaired | hidden_too_much | three tags kept | kept | kept | |
| R1-4.4 | recorded | hidden_too_much | all 6 labels HIDDEN | kept | kept | API 51 and 64 state the rules; these six examples are not listed. |
| R1-5.1 | repaired | speed | 63 and 68 ms CPU (rD), 119 and 123 ms (rJL) at 49,152 and 49,200 | 19 to 117 ms | rD 16 ms; rJL did not end in 2.5 s at 49,200 | NEW is slow on this input for another reason: NEW-1. |
| NEW-1 | open | speed | rD, `{auth: run}`: 58 to 75 ms at 49,200. NEW 0.56, 2.1, 8.1 s CPU at 12,300, 24,600, 49,200 | not slow | not slow (rD) | redact, word auth plus run, 8,000 and 16,000: NEW 63 and 245 ms, BEFORE 3 and 6 ms, NEW without the word 4 and 6 ms. |
| R1-5.2 | open | speed | 128 KB 59 ms; 3,200 members 253 ms; 64,000 quotes 50 ms | 26, 65, 15 ms | 26, 43, 13 ms | No growth above linear between the two sizes. Times move between runs. Not named. |
| R1-6.1 | recorded | hidden_too_much | `>` form: second run turns the line to stars (rA, ansi-unlocated). Blank form: same text | `>` form shows `<v>`, second run same | `>` form shows `<v>`; blank form to stars | Card item 21, last sentence; API 75. |
| R2-1 | repaired | leak_new | GH, NPM, HF, AKIA hidden (r, rT, rJL, rD, rB) | hides | SHOWS | rA on the written-code JSON line hides but the line no longer parses (ansi-unlocated), V050 too: card item 21; API 75. |
| R2-2 | repaired | leak_new | token and assignment hidden (6 functions); JSON line hidden by r, rT, rD, rB | JSON line breaks | SHOWS | JSON line: rJL SHOWS (known miss password-behind-a-broken-off-link); rA hides and breaks it: card item 21; API 75. |
| R2-3 | repaired | leak_new | object, list, JSON in JSON, code shape: rJL hides | same | hides (rJL) | The finding names rJL (and rT for the code shape). Plain r shows the object forms (also V040). |
| X1 (not from a review) | open | leak_old | `["..."]` form: r, rT, rD SHOW, rJL hides | same | same | Seen while running R2-3. Not named by json-string-not-decoded or the two curl entries. |
| R2-4 | repaired | leak_new | N17 copy hidden (r, rT, rB; other line also rJL, rD), JSON whole | hides, breaks JSON | as V050 | Same line through rJL, not a named function: the copy shows (V040 throws there); card item 19. N11 copy shows in all four. |
| R2-5 | repaired | leak_new | A (r, rT, rJL, rD, rB, rA, and in a string) and B hidden | A the same; B hides, breaks JSON | hides, breaks JSON; rJL throws | rA stars the number, so the line no longer parses, in all four: API 75. |
| R2-6 | repaired | leak_new | no copy left, JSON whole | no copy, breaks JSON | copies left | |
| R2-7 | repaired | broken_output | outer and inner JSON whole | same | same | The copy stays visible in all four (letters only: prop-refused-shapes). |
| R3-noteA | open | leak_old | body SHOWS, beginning shows (plus, glued, comma, line end) | same | same | API 38 says a bare beginning stays and the second argument is read, which covers the comma form; the other three forms are not named. |
| R3-noteB | repaired | speed | over 400 characters is not taken as a beginning (hidden) | same | stays | |
| R3-noteC | repaired | other | source has no repeated group of PREFIX_FORM | not checked | not checked | The CPV gate was not run. |
| R3-list comment | repaired | other | comment now says "rules for provider tokens" | not checked | not checked | |
| R3-doc4a | repaired | other | the 7 values stay, and API 38 no longer says they are hidden | stay | stay | |
| R3-doc4b | recorded | hidden_too_much | copy in the call hidden; the call alone stays | same | same | API 65: a copy of a hidden value. |

The unnumbered notes of review B were not run.

## How to run

One program, `recheck-2.ts`, in this folder. Each mode ends within 50 s.

| mode | output file | holds |
|---|---|---|
| none | recheck-2-results.txt | one line per input, four trees, and the NEW/BEFORE comparison |
| `probes` | recheck-2-probes.txt | narrower forms behind the rows above |
| `speed` | recheck-2-speed.txt | R1-5.1, R1-5.2, NEW-1 with its control and the pattern alone |
| `speed-new` | recheck-2-speed-new.txt | NEW at three sizes |

Controls in each tree: a planted visible value reads SHOWS through all six functions, a value behind `PW=` reads hides, and a broken JSON line is detected. Where copies are counted, a 6-character piece of a value with no whole copy would print PARTLY; none did.
Load average was about 80, so a "did not end in 2.5 s" line is a wall-clock limit; the CPU times of `speed-new` carry NEW-1.

Two slips, both outside this folder and left in place: recheck2-new.json (verdict words of a first trial, no value) and NEW-check.ts (an empty file).
