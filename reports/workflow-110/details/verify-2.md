# Verify 2: an attempt to refute the repair of issue 110 and the three open findings of recheck-4

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. `dbg110.ts` was not kept: `notes/verify-cause/dbg2.ts` makes the same texts for a seed. The exact input of an item stands in its program, not always here.

Neither result was refuted on what it hides. The repair in the scratch copy showed no loss in my runs, and the three findings of recheck-4 are still there. I found one fault of the repair in the hit counts, and two statements of the authors are narrower than written (the BEFORE figures of the smallest texts, and "0.5.0 shows all these forms" in the entry).

Folders: NEW = `NEW`, BEFORE = `BEFORE`, V050 = `V050`, V040 = `V040`, repaired = `verify-cause/core`. The real code is not changed. No test file and not the full suite were run, so the author's test figures are unchecked. CPU time of the repair was not checked (machine load 30 to 120).

## The repair

Setup: `cp -R NEW/core` to `verify-cause/core`, then the diff of `cause.md` applied with `patch -p1` (no rejects), not typed in by hand. Only `patterns.ts` differs from `NEW/core`. `diff -r` against the author's `cause/core` is empty. Some scratch files in `verify-cause` were made with shell redirects and not with the Write tool.

### Random program of dbg110.ts, seeds the author did not use

`verify-cause/dbg2.ts` makes the same texts as `dbg110.ts` for a seed and takes NEW from a folder given to it. The author used seeds 1 to 24. A planted loss was reported (`plant.txt`).

Unrepaired (`NEW`): 24 fresh seeds, 4 leak (401, 409, 431, 487), 6 losses in all. The other 20 prove nothing either way.

Repaired, the four leaking seeds, every text the unrepaired runs reached (in several 40 s windows, `SKIP` for the later ones):

| seed | unrepaired: texts, losses | repaired: texts covered | lost | broken | share that differs from BEFORE |
|---|---|---|---|---|---|
| 401 | 2985, 1 | 5554 | 0 | 0 | 70 % |
| 409 | 3078, 1 | 4791 | 0 | 0 | 70 % |
| 431 | 5632, 3 | 6603 | 0 | 0 | 70 % |
| 487 | 3858, 1 | 4414 | 0 | 0 | 69 to 71 % |

### A second random program with more pieces and entry points

`verify-cause/wide2.ts` adds pieces (Docker names, key data in base64, tool passwords, cookie, CRLF, tabs, brackets, codes) and reads through `redact`, `redactText` (plain and JSON), `redactJsonLine`, `redactDeep`, `redactBlocks` and `redactAnsi`. A planted loss was reported by all four of its comparisons.

Nine seeds (9113 to 9901), 16,681 results: shows more than BEFORE 0, more than NEW 0, a value that V040 and BEFORE hide 0, broken JSON 0, errors 0. These zeros are weak evidence: the nine seeds are only about 2,400 texts, the program was not run with the unrepaired code as the candidate, and only the planted loss shows that it can find one. The first program needed 3,000 to 10,000 texts for a real loss.

A second run over a finished text changed it in as many results with the repair as without (84 and 84; BEFORE 60). The counts give no sign that the repair changes this. The pass itself changes second runs in more results than BEFORE; I did not look into single texts.

### The smallest texts (verify-cause/leaks.ts, 20 rounds each)

Rounds that show the secret:

| text, entry point | repaired | NEW | BEFORE | 0.5.0 | v0.4.0 |
|---|---|---|---|---|---|
| leak 1, `redactText` of JSON | 8 | 18 | 8 | 8 | 20 |
| leak 1 with `identitytoken`, same | 7 | 18 | 7 | 7 | 20 |
| leak 1 with `registrytoken`, same | 10 | 17 | 10 | 10 | 20 |
| leak 2, `redactJsonLine` | 7 | 20 | 7 | 7 | 20 |

`redactBlocks` gives the same figures as `redactText` for leak 1. Broken JSON of the repaired copy: 0.

The author's table says BEFORE and 0.5.0 show nothing. That holds only when one glued word has 10 characters or more: `<w>` behind `mysql` in leak 1, `<v>` in front of `mysql` in leak 2. With 7 to 9 characters BEFORE shows the secret in every round, with 10 to 18 in none (400 rounds each). The repair gives the BEFORE result in both cases (200 rounds of each leak, 0 differences), so this is old behaviour and not a fault of the repair.

Through the other entry points: for leak 1, `redact`, `redactJsonLine`, `redactAnsi`, `redactDeep` and the plain text show the secret in all 20 rounds on all five versions. For leak 2, `redactDeep` and the plain text show it in all 20 rounds on all five versions; `redact`, `redactText`, `redactAnsi` and `redactBlocks` of the JSON show it in 7 rounds on the repaired copy, NEW, BEFORE and 0.5.0, and in 20 on v0.4.0.

### Hit counts: one fault of the repair (verify-cause/hits.ts to hits4.ts, count.ts). Open.

No secret shows and no text differs because of this; only `hits` is wrong.

- Forms of p7.ts, 312 cells: no difference in counts.
- Random texts: empty `hits` with a changed text 0, counts with an unchanged text 0. Where the repaired text equals the BEFORE text, the counts equal too. Where it equals the NEW text, they often differ, in both directions.
- 16,398 random texts through `redact`: more hits than markers in 525 (repaired), 525 (BEFORE), 746 (NEW). In 11 the repaired count is above both NEW and BEFORE and above the markers written.
- Smallest of those, with PW for the word password: `"auth": "<B>"mysql -p<w>"PW":"<v>"\"auth": "<B>"`. Through `redact` and `redactText`, 19 of 20 rounds: repaired 4 hits for 3 markers, NEW 3 hits for 3 markers, BEFORE and 0.5.0 2 hits for 1 marker (one secret shows), v0.4.0 1 hit for 1 marker (two show).

`docs/API.md` line 9 says `hits` is how many were hidden. Card items 10, 12 and 20 name other count faults, not this one. The likely cause is the credit that `hideBoth` adds to the counts of the reading without the pass; I did not trace it.

### Forms of p7.ts (verify-cause/p7.ts)

26 forms, strong and weak value, six entry points, 312 cells. Repaired against NEW: 0 differences. More than BEFORE: 0. JSON that does not parse: 0. Every form is hidden on the repaired copy except "k8s secret other key", which all five versions show.

## The three open findings of recheck-4 (verify-2.ts, output in verify-cause/verify-2-open.txt)

### d997684b-F10: a second run changes a result. Open.

Input: JSON object with a member named the word password, holding a string that is a JSON list with a BEGIN line of a PEM private key and no END line, and a second member `b`.

- NEW, BEFORE, `redact` and `redactText`: run 1 hides (1 hit), run 2 changes the first marker from private-key to assignment and counts 1 hit, run 3 counts 0. Both results parse. The BEGIN line does not come back, so nothing shows.
- Same with kind RSA under `private_key`. Stable through `redactJsonLine` and `redactDeep`, with an END line, and without the list.
- V050, V040: stable, but the `redact` result does not parse.

Searched: `KNOWN-MISSES.md`, the card 4W9L14BF, `docs/API.md`. None names it. `docs/API.md` line 10 says a second run "hides nothing more and counts nothing". Line 52 names a key that is opened and never closed as a document that is not repaired, and says nothing of a second run. Card item 1 is a different second-run case.

A real program can write this only in a rare case (a truncated key stored as a string list under such a name). The effect is the hit count and the marker kind.

### 4ce3c25e-Q2-gap: the copies of a value with a blank are not hunted. Open, leak_old.

Input: line 1 the name `db_` plus PW, equals sign, a blank and `<v>` in single quotes; line 2 `mysql <v>`; line 3 `x=<v>`.

- NEW, BEFORE: line 1 hidden, lines 2 and 3 show. Same with 10 and 24 characters, with the blank at the end, through `redactText`, and under the upper-case name.
- `redactDeep` and `redactJsonLine`: the member is hidden, its copy in another member shows.
- Control without the blank: all three lines hidden on all four versions.
- V050, V040: all three lines show. No version hid these copies, so it is not a regression.

Searched: none of the three names it. Card item 13 and `quoted-value-with-a-space` speak of the value itself staying visible. `prop-refused-shapes` lists twelve shapes and no blank. `docs/API.md` line 65 ("A copy of a hidden value anywhere else in the same text" is hidden) and line 21 (the copy of a member's value is hidden) read as promising the opposite.

A real program can write it: a stray blank inside the quotes of a settings line, with the same value used elsewhere.

### 4ce3c25e-Q5: `quoted-value-with-a-space` is partly false. Open, text only.

| form | NEW | BEFORE | 0.5.0 | v0.4.0 | the entry says |
|---|---|---|---|---|---|
| `sshpass -p`, blank at the end | hidden | hidden | hidden | visible | visible, and 0.5.0 shows it |
| `sshpass -p`, blank at the start or both ends | visible | visible | visible | visible | visible (true) |
| `STORAGE_KEY` or `session`, blank, 64 characters | visible | visible | visible | visible | see below |
| PW, blank, value with a comma, dotted, or with brackets | visible | visible | visible | visible | "Hidden instead" says hidden |

Controls without the blank are hidden on all versions (`session` and `STORAGE_KEY` included).

"Hidden instead" says that a value with a digit and letters of both cases between blanks in an assignment or a JSON pair is hidden. The last two rows of the table have such values and stay visible. For `STORAGE_KEY` and `session` one can argue that the entry speaks of passwords only; the PW row does not depend on that.

The two false points of the `sshpass` row: "at its start or end" is wrong for the end only, and "v0.4.0 and 0.5.0 show all of them" is wrong for 0.5.0. Proposal: narrow both sentences.

## Not done by this step

The final summary in `reports/workflow-110` was not written; this step writes only under `reports_dev/workflow-110`.
