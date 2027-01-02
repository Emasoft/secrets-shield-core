# Review: replaceAssignments (ef381d46, then da5c9f3b)

Blockers in da5c9f3b (/tmp/ssc-final43; core/patterns.ts identical to the worktree): none.
ef381d46 itself (/tmp/ssc-final42): 1 blocker, slower than the old pattern on heads joined by U+2028; fixed by da5c9f3b.

## Reasoning
- Head: once the head matches, the old pattern always matches: with an empty quote group the lazy value can reach \n, \r or the end of the text. So it never backtracks into lead, name or sign, and the greedy head alone gives the same parts.
- Quoted: value may cross U+2028/U+2029 (`[^\n\r]`), tail comment may not (`.`). Code does the same. First quote with a valid tail = lazy value.
- Tail: a `,` or `;` that is not taken leaves nothing that can match, so taking it always is right. Comment needs a blank before it: same.
- Empty value, head at the very end, quote as last character: agree (undefined counts as line end; a lone quote becomes the unquoted value).
- Unquoted: skipping a whole run of blanks is right; if the first blank fails, each later blank of that run fails too.

## The kept place
- Whether a place closes a value depends only on the text and the quote character, not on where the value began. `at` is the first such place (or \n, \r, end) from the search start.
- Search starts only grow. If `at >= from + 1`, it is still the first one for the later line. If a match ran past it, or the later value opens at that very quote, `at < from + 1` and it is searched again.
- One entry per quote kind, so another kind cannot use it. isQuote=false cannot leak over \n: a later line starts behind it.
- Not stale or wrong in any case found.

## Comparison (new = final43, before = final40; /tmp/rev42/cmp.ts, 38 s CPU)
- Parts given to the callback plus result text, against PATTERN: 1,700,366 texts, 3,874,851 matches (1,708,620 quoted, 1,800,935 with a tail, 762,855 values crossing U+2028/U+2029): 0 differences. 78,198 of them systematic (line ends x heads x values; every row of up to 5 pieces with second heads of both quote kinds behind U+2028).
- redact, redactText, redactJsonLine: 44,760 calls, 10,429 changed the text: 0 differences in text or hits, 0 exceptions.

## Loop and time (/tmp/rev42/time.ts, CPU ms, loaded machine, one run each)
- No endless loop: the unquoted loop advances or stops at the end; each match is non-empty, so lastIndex grows.
- Linear: each quote kind searches each place once. 19 shapes to 256k characters: at most 73 ms.

| shape | size | final43 | final42 | old pattern |
|---|---|---|---|---|
| heads with one quote kind, U+2028 | 4k | 6 | 112 | 6 |
| same | 16k | 6 | not run | 82 |
| heads with three quote kinds, U+2028 | 4k | 1 | 101 | 3 |
| same | 64k | 11 | not run | 913 |
| quote + blanks | 16k | 0 | 0 | 711 |
| type + blanks (`a:b<blanks>z`) | 16k | 0 | 0 | 734 |

- The old pattern was quadratic on U+2028 too; final42 had a larger constant, visible from 4k characters.
- redact on `a=<quote>x<U+2028>` 64k: new 41 ms, before 1151 ms.
- Other shapes at 256k: new up to about 7 times the old pattern, but 38 ms or less. Linear, no matter.

## Other faults (small)
1. core/tests/assignment-lines.test.ts: the kept place has no test of its own. In the 5-sign test a second head with a quote uses 4 of 5 signs; only the random test can mix two quote kinds behind U+2028. Suggest a generator of whole heads joined by U+2028 with both kinds. I did not check by mutation whether the present tests catch a stale place.
2. Untracked core/tests/zz-probe.test.ts lies in the worktree. Not mine; must not enter a commit.

Not done: test suite not run, as ordered. ef381d46 itself (final42) got no differential run, only reasoning and timing: the coordinator moved the review to final43.

Timing notes: time.ts imports final43, final42 and final40 and prints CPU ms (user + system) in the order final43/final42/old pattern. "not run" = skipped because the smaller size already took over 60 ms. Load average was about 130 to 160, so small figures are rough. CPU used: cmp.ts 38.0 s, time.ts 5.8 s.
