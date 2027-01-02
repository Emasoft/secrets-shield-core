# Review of fa717ea..dca2752 (branch v050)

Result: 2 blockers, 5 other faults. Neither blocker was introduced by this range: fa717ea gives the same output for both, and v0.4.0 hid the values. Blocker 1 is in the function this range changes to repair that fault, and the repair does not cover it.

Notation: `<V>`, `<W>` are fake 20-character secrets built at run time; `ESC`, `BEL` are the real bytes; `[M]` is `[JANITOR-REDACTED:assignment]`. Every input is `JSON.stringify({note: <text>})` unless noted. "new" is the unmodified copy /tmp/ssc-final35, "base" is fa717ea. Scripts and outputs are in /tmp/rev35.

## Blockers

### B1. A secret shows when the altered piece stands whole further on in the string (requirement 1)

Input text: `sshpass -pEY ESC]8;;BEL, ESC(BCookie:session=<V>ESC[J<W>\nsee ESC]8;;BEL done`
(there is no space between `EY` and the first ESC). Called: `redactText`; `redactDeep` gives the same.

- new:    `sshpass -p[M];;BEL ESC(BCookie:session=[M]ESC[J<W>\nsee ESC]8;;BEL done`: `<W>` is visible whole
- base:   the same as new
- v0.4.0: `sshpass -pEYESC]8;;BEL, ESC(BCookie:session=[M]\nsee ESC]8;;BEL done`: `<W>` is hidden
- Without the last line, `see ESC]8;;BEL done`, new hides `<W>`. That is the case the new tests cover.

Cause (`stretchesOf`, core/patterns.ts:1784): the comma went from the middle of a piece, so the first reading shows `;;BEL ` where the text has `;;BEL, `. The first search is `text.indexOf(rest, at)` over the whole remaining text. It finds `;;BEL ` at the later link end and jumps there. The pieces between are then behind `at`, the search ends in `undefined`, and `hideBoth` returns `first`, which shows what only `second` hides. (Confirmed with an instrumented copy: one `undefined` return per failing input.)

- In this shape (a comma dropped right behind a link code after a tool password) each later `;;BEL ` I tried triggers it: the end of a normal link (`ESC]8;;http://h.example/xBELdocsESC]8;;BEL for more`), or the plain text `if [ 1 ];;BEL x`. Nesting depth 1 and 2 both fail. Other ways for a character to go from a piece were not shown to leak.
- One trigger exposes the whole string: 50 places plus one late link end show all 50 secrets, also when the link stands after place 10. v0.4.0 shows 0 of 50.
- `mysql -p` and `curl -u me:` in place of `sshpass -p` fail in the same way. I tested those without the `ESC(B`, and there v0.4.0 shows `<W>` too.
- Not affected: `redactJsonLine` on the same input. `redact` on the JSON line shows `<W>` in v0.4.0 too.

Possible direction: when the alignment fails, do not return `first`. Placing the shown characters one by one, each at its first place from `at`, cannot fail while they stand in the text in that order. The rule for marks with an empty stretch (F1) needs its own answer.

### B2. An unclosed quoted value before a link ended by ESC backslash and a written code (requirement 1; older than this range)

Input text: `token="<V>ESC]8;;http://h/aESC\\u001b[0m<W>`, where `ESC\` ends the link and the six characters `\u001b` start a written code. The assignment is at the start of the text and its quote never closes.

- new and base: the text comes back unchanged, so `<V>` and `<W>` are visible, in `redactText` for JSON and for plain text, and in plain `redact`
- v0.4.0: `token=[M]ESC]8;;http://h/aESC\\u001b[0m`
- Without `<W>`, `redactText`, `redactJsonLine`, `redactDeep` and plain `redactText` all show `<V>`; v0.4.0 hides it in all four.
- Second shape: ` --password EYESC]8;;http://h/aESC\\u001b[0m<W>' x`: `<W>` shows, v0.4.0 hides it.
- Fine: the same with a real `ESC[0m`, with a link ended by BEL, or with the quote closed.
- Likely cause, inferred and not proven: `WRITTEN` in core/escape.ts has `(?<!\\)`, and the backslash that ends the link stands right before the written code, so the code is not recognised. KNOWN-MISSES.md has no line with "never closes", "unclosed" or "no closing quote"; I did not read the file whole.

## Other faults (not blockers)

F1 to F3 are direct calls of `hideBoth`, which v0.4.0 does not have, so there is no v0.4.0 output for them.

- **F1. Alignment also fails when a hidden value begins with the short piece that follows it.** Direct call `hideBoth("p=;<S>;<K>", "p=;<S>;[M]", "p=[M];[M]")` returns `first`, with `;<S>;` visible, although `second` hides it. The piece `;` is found at the start of the value and `else if (marks.length > 0) return undefined` ends the join. Not reached through a public function: hand-made shapes (URL password beginning with `@`, `curl -u :`, quoted values) did not trigger it.
- **F2. A join can break JSON carried in a string.** Direct call:
  - text   `{"k":", 😁\u001b[0m\"\u001b[0m\n"}`
  - first  `{"k":", 😁\u001b[0m\"\n"}`
  - second `{"k":", 😁\u001b[0m\"\u001b[0m"}`
  - result `{"k":", 😁\u001b[0m\"\"}`, which no longer parses, while all three inputs do.
  Character-by-character extension takes the backslash of a dropped code for that of the next escape. 42 of 95,878 random joins. `hideBothStrings` checks only the outer document. Not reached through a public function in about 22,000 calls.
- **F3. A join can leave half of a surrogate pair.** Direct call `hideBoth("x😀😁)", "x😁)", "x😀)")` returns `x\ud83d)`. 36 of 240,012 random joins. Not reached through a public function.
- **F4. Two comments are not true.** In `stretchesOf`, "Any places will do" holds for what is shown when the join succeeds, but a wrong place makes the join fail (B1). In `hideBoth`, "When a piece of one stands nowhere ... it is `first`" leaves out the case where the piece stands in the text but the search has passed it.
- **F5. docs/API.md line 43 is not fully true.**
  - "what any reading finds is hidden": false for B1 and B2.
  - "on a line of JSON ... the code mostly stays whole (not when the assignment stands right after a written line end)": there is a second exception. For `sshpass -pEYESC]8;;BEL, ESC(BCookie:...`, `redactJsonLine` and `redact` return `sshpass -p[M];;BEL`: ESC, `]` and `8` are gone. `redactText` keeps the code there, unless B1 applies.
  - True as written: codes with 1, 4, 15 and 16 backslashes are read, 17 are not; and the line-end exception.

## Time (requirement 4): linear, no blocker

CPU of `redactText`, new against v0.4.0:

| text | places | size | new | v0.4.0 |
|---|---|---|---|---|
| words | 1 | 1 / 2 / 4 MB | 8.5 / 16.5 / 32.4 s | 1.3 / 2.5 / 5.1 s |
| words | 50 | 0.5 / 1 / 4 MB | 4.3 / 7.9 / 31.8 s | 0.66 / 1.3 s / not measured |
| words | 500 | 0.5 / 1 / 2 / 4 MB | 5.2 / 9.5 / 17.9 / 36.2 s | 0.74 / 1.4 / 2.8 / 5.4 s |
| `ab ` repeated | 500 | 1 MB | 10.1 s | 1.4 s |

It is about 6 to 7 times slower than v0.4.0, and most or all of that was there before this range (CPU of `redactText`, new / fa717ea / v0.4.0): 0.5 MB with 1 place 4.0 / 4.1 / 0.64 s; 2 MB with 500 places 19.6 / 16.3 / 2.8 s; 4 MB with 500 places 36.2 / 36.2 / 5.4 s. The 2 MB and 4 MB runs disagree on whether this range costs anything; each ran once, so the cause of the gap is unproven. fa717ea shows all 500 secrets in both, new none.

`stretchesOf` alone on six bad shapes (all commas gone, periodic text, equal letter sums, budget spent) at 125, 250 and 500 KB grew at most about 2.5 times per doubling; the worst took 0.6 s at 500 KB.

Load: these are CPU times, not elapsed times, of single runs on a busy machine. The 50 and 500 place runs up to 2 MB (v0.4.0 and most of new) ran in the background for several minutes next to one random run at a time; for a short while the first timing script may have run beside them too. The exact overlap was not recorded.

## Tried and found fine

- **Successful joins never show more than either input**, apart from the start of a link code: 0 of about 239,000 random direct joins.
- **Ordinary text**: in those joins none that both readings show was lost. In the 1 to 4 MB runs all the filler text stayed.
- **Budget spent and the next visible stretch more than 2,048 characters away**: private keys of 3,200 to 9,000 characters behind 360 to 1,500 places, and cookie values up to 10,000 characters: nothing shown, no line lost. The instrumented copy confirmed for the key cases that the budget was spent. Both readings spent it at the same point and misplaced alike; a case where only one of them runs out was not found, so that is not proven safe.
- **500 to 1,000 places in one string**: all hidden, every line between them kept, as the commit says.
- **Input that already holds markers**: `hideBoth` returns `first` by design. The random texts did not include such input, so this is from reading only.
- **End-to-end random runs** (nesting depth 1 to 3, `redactText` and `redactJsonLine`, about 22,000 calls that compare with v0.4.0 and fa717ea): no broken JSON, nothing visible that fa717ea hid, and 4 values visible that v0.4.0 hid. All 4 have the link end plus written code of B2. The runs did not generate B1 with a leak; it came from a hand-made shape, so a clean random run is weak evidence here.
- The machine was busy, so the random runs are small. Some of my runs took 2 to 5 minutes, over the limit of about one, and some tool output of the random runs printed whole made-up secrets; none is in this report. No test suite was run, and no file in the repository was changed except this report.
