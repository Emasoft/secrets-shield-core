# Review of dca2752..0892e6fa (branch v050)

Result: 4 blockers, 5 other faults. Blockers 2 and 4 are new in this range; 4 is a wanted exemption that goes too far. Blockers 1 and 3 show the same in the copy before it. The two blockers of review-dca2752.md (B1, B2) are repaired for the inputs given there, in all entry points tried.

Notation: `<V>`, `<W>` are fake 15 to 20 character secrets built at run time. `ESC`, `BEL` are the real bytes. `[M]` is `[JANITOR-REDACTED:assignment]`, `[J]` is `[JANITOR-REDACTED:jwt]`. "new" is /tmp/ssc-final36, "before" /tmp/ssc-final35, "v0.4.0" /tmp/ssc-rel040b. "line" means `JSON.stringify({note: <text>})`. Scripts and outputs are in /tmp/rev36.

## Blockers

### 1. An earlier marker in the same string switches the joining off (older than this range)

Input text: `[J] ESC(BCookie:session=<V>ESC[J<W>`, as a line. The marker can stand before or behind, also on another line of the string.

| function | new | before | v0.4.0 |
|---|---|---|---|
| `redactText(line)`, `redactDeep(line)`, `redactText` of the line inside a second document | `...session=[M]ESC[J<W>` | same as new | `...session=[M]`, `<W>` hidden |

- Without the marker, new hides `<W>` in `redactText(line)`. `redactJsonLine(line)` and the plain text are fine.
- Cause, by reading and by the marker being the only difference: `hideBoth` returns `first` when `text.search(MARK_SPLIT) >= 0`, before any alignment.
- `ESC[J` alone could be put under `terminal-code-gaps`, but the fault does not need it. These hold only codes the library reads (JSON written with `\/`, `\u001B`):
  - `mysql -pEY ESC]8;;BEL --password EY ESC]8;;http://h/a ESC\<W> [J]` (no space between `EY` and ESC): new and before show `<W>`, v0.4.0 hides it.
  - `ESC]8;;BELCookie:session=<W>@h/p<W> [J]`: new and before show the second `<W>`, v0.4.0 hides it.
- KNOWN-MISSES.md does not list it. `cookie-value-partly-a-marker` and `value-before-a-glued-secret` are about a value that holds a marker, not about a marker elsewhere in the string.
- Plausible: text that was redacted once and is read again, with new output behind it.

### 2. A secret behind an open tool quote and a link ended by ESC backslash shows (new in this range, change B)

Input text: `ESC]8;;hBELsshpass -p'xESC]8;;http://h/aESC\ESC[0mCookie:session=<W>`

| function | new | before | v0.4.0 |
|---|---|---|---|
| `redact(line)` | unchanged, `<W>` visible | `<W>` hidden | `...session=[M]` |

With the first link written as text (`\u001b]8;;h\u0007sshpass -p'x...`, the rest the same), `redactText(line)`, `redact(line)`, `redactDeep(line)` and `redactText` of a line inside a document all show `<W>` in new; before and v0.4.0 hide it in all four.

- Also with `-p"` in place of `-p'`, and with the quote closed behind `<W>` (written first link). Also with `Cookie: session=<W>` and `https://u:<W>@h` (real first link, `redact(line)`).
- Needed: a code directly before `sshpass`, an opening quote, the link ended by `ESC\`, a second code directly behind it, and the secret glued to that. A space after the first code, or a line end before `Cookie`, and new hides it.
- Probable cause, not traced: on the raw line the link end and the next `\u001b[0m` stand as `\u001b\\\u001b[0m`. BEHIND_LINK now removes both, so `Cookie` is glued to the quoted password in every reading. Before, the second code stayed and kept them apart.
- The same text unencoded shows `<W>` in all three versions, so v0.4.0 hid it on the line by its reading of the raw escapes. The shape is rare.
- Related, older: `\e[1msshpass -p'xESC[0mCookie:session=<W>` as a line inside a second document, `redactText`: new and before show `<W>`, v0.4.0 hides it. Also with `mysql -p'x`, and with a BEL link.

### 3. redactJsonLine breaks a JSON document carried in a string (older than this range)

Input text: `sshpass -p'ESC(B"}Cookie:session=<W>`, called as `redactJsonLine(JSON.stringify({d: JSON.stringify({note: <text>})}))`

- new and before: `{"d":"{\"note\":\"sshpass -p'[M]\"}[M]"}`: the outer line parses, the document in `d` does not
- v0.4.0: `d` stays a document, `<W>` hidden
- Also with `ESC[0m`, a BEL link, `-p"`, a space before `Cookie`, and an ordinary JSON object behind the quote: `sshpass -p'ESC[0m{"a":"b"} Cookie:session=<W>`. Lower and upper case `\u001b` alike.
- Without any code nothing broke. `redactText` and `redact` kept the document whole.
- `redactJsonLine` checks only the outer line with `parseable`.

### 4. isCutFileName shows made-up keys, and is wider than its comment (new in this range, change C)

Visible in new, hidden before and in v0.4.0, through `redactText`. `<K>` is `sk-` and 25 random lower-case letters, `<P>` is a made-up key of words such as a proxy master key. The strongest case is the first row: a copy of a key that is hidden elsewhere in the same text.

  | input | how plausible |
  |---|---|
  | `API_KEY=<P>`, line end, `see ...<P>.env` | low. The key is hidden on the first line and shown on the second: propagates() refuses slugs. The same for `<K>` |
  | `copied to ...<P>.env`, `"...<P>.prod"`, `--api-key ...<P>.prod`, `Using key …<P>.local` | low: a person's own key of words only, with dots before it and an extension-like tail |
  | `...<P>.aB3dE5fG7hJ9kL1mN` | very low: the whole key, tail included, is visible |
  | `old key was ...<K>.then rotated` | very low: no capital and no digit in a random key, and no space behind the full stop |

  "Lower-case words joined by hyphens" is not what is checked: one run of 25 letters passes, because the hyphen of `sk-` is enough. A limit on the length of one word, and no exemption when the same value is hidden elsewhere in the text, would close most of it. It is a blocker by the rule of the brief: v0.4.0 hid these and KNOWN-MISSES.md has no entry. The exemption itself is intended (issue #27, API.md), so the way out can be a narrower test, an entry, or both.
  Still hidden: a digit, capital or `_` in the key; `=`, `(`, `/` or a letter before the dots; four dots; `Bearer ...`; a quoted `OPENAI_API_KEY="..."`; a JSON pair `api_key`; an `api_key:` line.

## Other faults

- **F1. API.md: "Behind a tool password the code is cut up to its `;;`" is not true of every code.** `sshpass -p<V>ESC]0;ttBEL ssh h` gives `sshpass -p[M] ssh h`: a title code goes whole. `sshpass -p<V>\u001b]8;;http://h\u0007 ssh h` (code written as text) gives `sshpass -p[M]\u001b]8;;http://h\u0007 ssh h`: it stays whole. True for real links ended by BEL or ESC backslash, for `sshpass`, `curl -u` and `mysql`.
- **F2. API.md: "only `redactAnsi` keeps it" is not true both ways.** `redactAnsi` does not keep it when given a line of JSON: `sshpass -p<V>ESC]8;;http://hBEL ssh h` as a line loses `ESC]8`, and inside quotes the whole code is masked. The same holds for a written code inside quotes in plain text. And the other functions do keep a written code behind an unquoted password (F1).
- **F3. API.md: the paragraph lost its grammar.** The new sentences stand between the two limits announced by "Two limits:", so the second begins as `only redactAnsi keeps it; and when a link code stands inside a URL`.
- **F4. API.md, openaiKey48: "redact and the functions built on it leave a match" is not true on a line of JSON when the dots stand at the start of a line inside the string.** `JSON.stringify({o: "a\n...KEY_list-carried-over-from-the-last.md"})`: `redactText`, `redactJsonLine` and `redact` hide the name. `\n` is two characters on the raw line, so the dots do not start a word. As plain text, and with a space before the dots, the name stays. It hides too much, nothing leaks. "Joined by hyphens" is untrue, see blocker 4. The start-of-word limit and the extension limit are true as written.
- **F5. wholeLength does not keep every join whole.** Direct random calls of `hideBoth` with well-formed inputs gave half characters (1,629, then 795) and broken escapes (996, then 480) in 1.4 million and 0.66 million joins, the second run with a better random generator. In every example I printed, my generator had itself cut inside a character or an escape, which no rule is known to do, so I take them for artefacts of the test. I read one or two examples of each kind only. No case came from a public function; blocker 3 has not been traced to it. "Returned first" (514, then 254) was also counted there: in the printed examples the join did run, and only the start of a link code was shown again.

The other changed sentence, "inside the quotes of one it goes whole", is true for `redact`, `redactText`, `redactDeep` and `redactJsonLine`, with BEL, ESC backslash, title and written codes.

## Tried and found fine

**Change A, by reading**
- `at` never passes `latest[done]`, so the last search, for one character, always finds it. Each round places at least one character: the loop ends. Stretches come in order and do not overlap, and marks left at the end are written.
- `latestPlaces` is undefined only when the shown characters are not in the text in that order. I found no public call where that happened. The strings that are joined are decoded first, and nested documents are joined one by one in `hideOriginals`; in `hideBothStrings` a nested document is written again with other escapes, so it can fall back to `first` there. Documents written with `\/`, `\u001B` and `\u00e9` gave no leak from it.

**Change A, by direct random joins**: 1.4 million with separate payload letters. No payload shown that one reading hides, no mark lost, never more marks than both have together, no mark doubled in a row, no exception. A zero-length stretch did no harm. In a first run what showed again was, in the examples printed, the start of a link code, which `beforeCutLink` does by design.

**Change B**: 38,880 combinations of text before, link, code and secret, 6 entry points: only blocker 2 leaked. No text without a code was lost in the outputs I read; there was no separate check that counts lost ordinary characters.

**End to end**: about 5,100 changed known shapes without markers (61,000 calls, 7 encodings) gave blockers 2 and 3 only; 500 with markers gave 14 shapes, all of blocker 1. A purely random run of 1,500 texts found nothing, which is weak evidence.

## Time: no blocker

The machine was under heavy load, with another speed test beside it.

- `hideBoth` alone, CPU at 125 KB / 250 KB / 500 KB / 1 MB, single runs: many short pieces 71 / 77 / 217 / 289 ms; one repeated character 8 / 14 / 28 / 52; 1000 cut places 31 / 54 / 82 / 167; every comma gone 74 / 141 / 368 / 513; scattered pieces after many misses 39 / 34 / 62 / 106; backslashes 9 / 16 / 36 / 68. About linear.
- The two code patterns, new against before, alternating, median of 3, at 50 / 100 / 200 KB: all 11 shapes about linear. Chains of written links that never end: ratio 1.0. Worst ratios: a real link followed by a long open written address 2.5 to 2.8 (64 ms at 200 KB), a repeated real link with an open written one 1.9 to 2.3. No nested repetition blows up: after the repeated group nothing has to match.
- `redactText`, alternating, median of 3, at 50 and 100 KB: new/before 0.98 to 1.05. New/v0.4.0: words 1.1 to 1.2, chained written links 2.7 to 3.2, 100 cut places 6.3 to 6.4. So text with many cut places costs about 6 times what it did in v0.4.0: a constant factor, which was there before this range, and it did not grow between the two sizes.

## Not checked

- `redactText` on 1 MB; `hideBoth` alone was.
- `redactBlocks`, the scan functions and `redactAnsi`, except `redactAnsi` for the API.md sentences.
- Whether the budget running out in one reading only can misplace marks end to end.
- The rest of docs/API.md, and the tests of this range. No test suite was run and no repository file was changed except this report.
- Deviations: the second run of the direct joins (c.ts) and the first random run (b.ts) ran at the same time for some minutes. The other scripts ran one after the other, and nothing of mine ran beside the timing script. The first files in /tmp/rev36 were not written with fastedit. The untracked `core/tests/zz-probe.test.ts` in the worktree has the date 2026-12-22, so it is older than this review.

Short forms in some examples of this file, so that no secret scanner takes them for a secret: `PW` is the word password, `TK` the word token, `KEY_` the start `sk-` of an OpenAI key, `https:~` is `https://`.
