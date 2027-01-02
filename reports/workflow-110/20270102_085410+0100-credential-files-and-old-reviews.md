# Issue #110 and the second run of the old reviews

State of 2027-01-02, on `next` at 23a39215. Two workflows of agents did two things: they attacked the first version of the rules for credential files (#110), and they ran the findings of the 19 independent reviews in `reports/reviews/` again on today's code. The main agent then rewrote the rules, ran all programs again on the new code and wrote this report. All values are made up. `<v>` is such a value, `<name>` the name of a secret.

Versions: `next`, **0.5.0** (branch `v050`, 832b6f55) and **0.4.0**.

## Result in short

- #110 is built, in its third version. Every planned form is hidden, with one exception: a short password without a digit in a YAML block. The second version, 52a4e7a9, must not be used: in rare glued texts it shows a password that 0.5.0 hides.
- Of the 169 items of the old reviews 102 are repaired, 33 are still there and written down, 24 were open, 6 could not be reproduced, 4 were not checked.
- Of the 24 open ones 3 are repaired since: two new faults of `next`, and a wrong entry in KNOWN-MISSES.md. Of the other 21, **one shows a value that 0.5.0 hides** (number 1 below). 0.4.0 hides none of the values that the open ones show.
- Found on the way: a value of about 6 million characters makes every version throw under Node (#111).

## Issue #110: the targets, set before the work

| Target | Result |
|---|---|
| Every planned form is hidden through `redact`, `redactText`, `redactJsonLine` and, as a member, `redactDeep`, strong and weak | Met but for one: in a YAML block a password of fewer than 16 characters without a digit stays. It is judged like the same value on the line of its name, which stays too |
| Nothing that was hidden becomes visible, no JSON breaks, 500,000 random calls | Met. 1,063,860 calls through seven functions, over texts that hold every form, glued to commands, URLs and each other: 0 lost, 0 broken. The rules hid something more in 778,200 of them |
| At most 1 false hit in 20,000 real files, 0 in the output of `grep -n` | Met. 29,499 files of sources, packages and plugins: 3 hits, all of them lines of a `.pgpass` in the tests of a PostgreSQL driver, and no false hit. 3,787 files written as `grep -n` prints them: 0 |
| At most 5% more CPU time on source text, and time in step with the length | Met after a repair. Counted in processor instructions on five folders: 0.90 to 1.05 times as many as before the rules. An earlier state (d68726ac) took 1.11 to 1.26 times as many, because three patterns were tried at every character. `redact` as a whole got faster too: a text with a backslash no longer goes through the whole pattern for terminal codes. 37 shapes made to be slow grow in step with the length in three functions |

How the rules came to this state:

1. The first version (c938f4b8) lost values that the version before it hid, broke JSON at a written quote, hid 40 of 82 ordinary texts, and its time grew with the square of a run of backslashes. A random comparison found the losses and the broken JSON, the attack of the first workflow the slow texts, the false hits and many spellings that were missed.
2. The second version was pushed on 2027-01-02 as 52a4e7a9. 520,000 random calls found no loss, but the texts of that comparison did not hold all forms. The second workflow named a loss with the name `identitytoken`, and a wider comparison found one more, with a command glued to a login. Both stand in glued texts that no program writes.
3. Both came from the same cause: the rules ran among the other rules, and the marks they wrote changed what the next reading saw. In the version of 23a39215 they run behind all other readings. Nothing reads the text after them, so a mark can only take the place of text.

The numbers come from three states: 593,061 calls from 40113a3a and 470,799 from 23a39215, the files from 40113a3a and d8da8b47. In 181,363 calls 23a39215 gave the same result as d8da8b47. The suite has 2,117 tests, all pass.

10 of the 82 ordinary texts change, all with a value that looks like a secret. Spellings that stay visible are in KNOWN-MISSES.md, entry `credential-file-forms`.

## The old reviews

| Group | Reviews | Items | Repaired | Written down | Open | Not reproduced | Not checked |
|---|---|---|---|---|---|---|---|
| 1 | faf6dffa, c96a36d0, fc661667, ef381d46 | 30 | 11 | 9 | 6 | 3 | 1 |
| 2 | c1b4f396 with e00e0906, 1474769d, 290c585f | 34 | 19 | 6 | 9 | 0 | 0 |
| 3 | 524215f1, 3370bcfe, 0892e6fa, 4345d9ff | 35 | 24 | 5 | 3 | 1 | 2 |
| 4 | d997684b, 7569a6ff, 4ce3c25e, 06ba3574 | 29 | 18 | 8 | 3 | 0 | 0 |
| 5 | ff887e3e, cad8a880, 33e8f53c, dca2752 | 41 | 30 | 5 | 3 | 2 | 1 |
| | | 169 | 102 | 33 | 24 | 6 | 4 |

"Repaired" means: clean on the input as the agent rebuilt it. For some items the input did not show the fault on the reviewed commit either, so there it proves nothing. The audit of 2026-12-18 and the release review of #19 were not part of this run.

### Open, and not written down anywhere before this report

Repaired since: the error of Node on a run of letters without a name in front (cc689aaf, test `tools/tests/long-run.test.ts`), and the slow run of backslashes behind `auth` (5b994c6c).

| No. | Id | What shows or goes wrong | 0.5.0 | 0.4.0 |
|---|---|---|---|---|
| 1 | R1-1.5 | An XML element with `<w>`, and on the next line a JSON member `<name>=<w>curl -u me:<v>` with nothing between `<w>` and `curl`: `<v>` shows | hides it in `redactText` and `redactDeep`, by luck: the copy of `<w>` became a marker and `curl` the start of a command | shows |
| 2 | R1-2.2a | `{"name": "<session cookie>", "value": "<v>"}` through `redactDeep`. `redactJsonLine` hides it. A browser exports cookies like this | the same | the same |
| 3 | R1-2.1 | A member whose name is a session cookie with more text behind it (`<cookie> x = '`), through `redactDeep`. `redactJsonLine` hides it | the same | the same |
| 4 | 4345-3b | `["<name>=", 12345678901, "x"]` with a blank before the number. Without the blank it is hidden. Python writes lists with this blank | the same | the same |
| 5 | 3370-F5.rJ | A netrc password with a quote inside: the part behind the quote | the same | shows all |
| 6 | 4ce3c25e-Q2 | `<name> = ' <v>'` is hidden, two copies of `<v>` on later lines are not | shows all | shows all |
| 7 | R1-1.1t | A JSON document in a string that holds a written tab: the copy of its value in another member | the same | the same |
| 8 | R1-1.4e | `f("<name>:", <name>="<v>")` with the first name in quotes | the same | the same |
| 9 | X1 | A list with one string, in it a `curl` with an open quote and a cookie | the same | the same |
| 10 | R3-noteA | A call with the name of a secret as first argument and a provider token that is written as two strings (its first letters, and the rest behind a `+`, a comma, nothing or a line end): the rest | the same | the same |
| 11 | faf6-L4a | A copy of a value cut by a colour code, through `redactDeep` | the same | shows more |
| 12 | faf6-L4b | A URL password with a real tab, its copy with a written tab | the same | the same |
| 13 | c96-F2 | A link code that ends in two ESC and a backslash inside a value: the part behind it | the same | the same |
| 14 | B-H5a | A user that is a marker, a password and a query behind `curl -u=`: one copy | the same | shows two |
| 15 | faf6-S2b | The scanner makes no plan for a `.jsonl` file with a list such as `["<name>=",<number>,"y"]` or `["Cookie: session=",7]`, so it does not write the file and its other secrets stay | the same | the same |
| 16 | faf6-S2a | The count of `redactJsonLine` is 2 where the plan of the scanner has 1 | 1 and 1 | 1 and 1 |
| 17 | d997684b-F10 | A second run turns a marker for a private key into one for an assignment. Nothing shows | stable, but its JSON is broken | as 0.5.0 |
| 18 | 3370-F7d and B-F7c (one fault, two items) | A copy takes the `;` behind it along | the same | keeps it, and shows the value |
| 19 | 4ce3c25e-Q5 | KNOWN-MISSES.md, `quoted-value-with-a-space`, was partly wrong: behind `sshpass -p` a value with a blank only at the end is hidden, and some forms it called hidden show. Corrected with this report | | |
| 20 | R1-5.2 | 3,200 members take about 300 ms. In step with the length | 98 ms | 54 ms |
| 21 | D-time | `redactText` with 500 places, 500 kB: 2.3 to 3.0 s. In step with the length | 2.1 to 2.6 s | 0.7 to 1.0 s |

### Written down, but worse than a release

| Id | What | Which release does better |
|---|---|---|
| B-H3 | Two secrets that overlap: one of them shows in 20 of 40 places | 0.4.0: 0 of 40 |
| 5242-S1, 5242-S2, c96 F4 (15 digits), c96 N1 | A number behind a string that ends in the name of a secret, or its copy | 0.4.0 hides it, and breaks the JSON in most of these forms |
| 7569a6ff-B2 | A cookie value with an old marker glued to it, in a document inside a string | 0.4.0 |
| faf6 D2a, D2b, D3, d997684b-F11 | A document in a line with other text no longer parses | 0.5.0 keeps it whole |
| all rules of `next` together | 14 to 26% more processor instructions on sources | 0.5.0 |
| d997684b-F3 | 700,000 lines take 2.0 to 4.6 s of CPU time | 0.5.0: 0.5 to 0.65 s |
| 4ce3c25e-Q2 | A path in the middle of a line, and a file name with a digit in backticks, are hidden behind the name of a secret | 0.5.0 and 0.4.0 leave them |

## Not checked

- fc661667 Fault 1 (an old marker counted twice), 0892e6fa F5 (the function is not exported), one sentence of a commit message, and B-H5b (the review gives no input).
- The worker and the vault of the scanner were not run on these findings, only its planner. The bridge was not run in this comparison; its own tests pass.
- Linux. Everything ran on macOS with bun 1.3.14 and Node 22.24 and 26.15.
- The machine was under load, so times are CPU times of single runs.

## What follows for 0.6.0

1. Decide on number 1. It is the only value that 0.5.0 hides and `next` shows. Recommended: write it down as a known miss. The form is a value glued to the word `curl`, and 0.5.0 hides it only when an XML element with the same value stands above it.
2. Repair 2, 4, 5 and 6. Real programs write these forms.
3. Look at the four documents that 0.5.0 keeps whole, before a consumer finds them.
4. Put 3, 7 to 18, 20 and 21 into card 4W9L14BF.
5. #111 needs a decision of its own.

## The working reports

`details/` holds the nine reports of the agents: the attack, the cause of the losses with a second design, two verifications, and the five tables of the old reviews with what each version does for each item. Read the row there before you repair a finding. Its exact input is in the program: search the id (for example `R1-2.2a`) in `tools/checks/reviews/recheck/verify.ts` and `recheck-1.ts` to `recheck-5.ts`.

## How to run it again

The programs and their outputs are in `tools/checks/reviews/recheck/`, described in the README one folder up. The comparison with the version before the rules is `tools/checks/0.6.0/credential-files.ts`, the count of instructions `tools/checks/0.6.0/instructions.ts`.
