# Recheck of the findings of four reviews

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

Versions: NEW = NEW, BEFORE = BEFORE, V050 = V050, V040 = V040.
Program: `recheck-5.ts` (`bun recheck-5.ts A|B|C|D|SPEED|PLANT`). Outputs: `out-*.txt`, one line per case and function.
With `RECHECK_AT=<commit>` the program adds the commit that a review read (copies under `at/`, outputs `at-<commit>-<group>.txt`).

## Result

41 items: 30 repaired, 5 recorded, 3 open, 1 not checked, 2 not reproduced.

- NEW gives the same result as BEFORE in all compared cases. The only differing lines are CPU times and the scan cases (the BEFORE folder has no `scan/`).
- One leak that v0.4.0 does not have is left, and it is recorded: B-H3.
- Open: B-H5a (a copy stays visible, v0.4.0 shows it too), B-F7c (two `;` lost), D-time (about 3 times the CPU time of v0.4.0).
- V050 (0.5.0) still breaks JSON, or a document in a string, in cases that BEFORE keeps whole: A2, A3, A5, B-H4, B-F6, C-B1, C-B2 without a name, C-B3.

Checks of the checker: a planted leak, broken line, broken inner document and lost word were each reported (`out-PLANT.txt`).
For most repaired items the same input showed the fault on the reviewed commit: A1 to A6 and R1 on ff887e3e (A3 on 3370bcfe, because the second copy of that review is no commit), B-H1, H2, H4 on cad8a880, B-F1 to F6 on 3370bcfe, C-L1 to S1 on a3244926, D on dca2752.
Parts that did not show on the reviewed commit, and so prove nothing about the repair: the curl forms of C-B4, the curl and mysql forms of C-B1, and the direct letters-only, identifier and digits shapes of R1 (these show in all versions).
The sweep for R1 (1,782 inputs, `probe3.ts`) found 0 cases where BEFORE or NEW show more copies than V040; on ff887e3e the same sweep found 204.

The review files carry marks where a sanitizer replaced parts of their inputs. Those inputs were rebuilt, for example as `"PW=",<n>,"x"`.
In the table: PW = the word password, TK = the word token, KY = apikey, NM = DB_ and PW in capitals, M = the redaction mark.
`shown a/b` = copies of the secret in the output / in the input.

## 20261226_210030 (ff887e3e)

| id | finding | BEFORE | V050 | V040 | status |
|---|---|---|---|---|---|
| A1 | text after a copy and a curl command is lost | nothing lost, hidden | same | copy shown 1/2 | repaired |
| A2 | JSON-shaped password breaks another document | document whole (object, pair, list) | breaks pair and list | breaks pair and list | repaired |
| A3 | weak value with a quote breaks the inner document | whole, hidden | broken in 10/20 | shown or broken | repaired |
| A4 | longer secret shows its rest behind written quotes | hidden | hidden | hidden | repaired |
| A5 | quoted value with a code behind `NM: ` | line parses, hidden | line broken | copies shown 2/3 | repaired |
| A6 | keys and neighbours of a JSON-shaped value hidden | kept (slug, word, date, list) | same | same | repaired |
| R1 | leak on the first copy, already repaired then | hidden (strong value) | hidden | hidden | repaired |

Notes. A2: where the inner value is only a part of the password, that part stays visible in the other document.
A3: in the two-line form with a written quote the copy of the 9-character value stays visible (10/20); V040 shows 20/20.

## 20261227_073855 (cad8a880), with the repeated F1 to F7 of 20261227_030655

| id | finding | BEFORE | V050 | V040 | status |
|---|---|---|---|---|---|
| B-H1 | hidden number and a copy with `]` cost the line its end | line parses | parses | broken | repaired |
| B-H2 | hidden number beside a code | parses, no digit left | same | broken | repaired |
| B-H3 | two overlapping secrets, `<z>` shown | 20/40 | 20/40 | 0/40 | recorded: KNOWN-MISSES copies-hunted-with-their-signs (4) |
| B-H4 | code moved out of its string | parses | broken | broken | repaired |
| B-H5a | `<v> curl -u=M:<b>?KY=<v>`, first `<v>` shown | 1/2 | 1/2 | 2/2 | open |
| B-H5b | copy of `<a>-<b>` before a sign shows 10 characters | 8 signs tried, none shows | none | none | not checked: the review gives no input |
| B-H5c | member value hidden whole takes `pwd=` from the log | `pwd=` lost | lost (not through redactDeep) | kept | recorded: docs/API.md, row redactDeep and "Hidden on purpose" (no word on the missing strength test) |
| B-H5d | scan takes the first letter of a word behind a broken code | no `scan/` in the folder | word kept | word kept | not reproduced (also not on cad8a880; the review gives a fragment) |
| B-F1 | `curl -u <a>:<b>` known secret, `<a>` shown | hidden | hidden | hidden | repaired |
| B-F2 | curl password behind a user with a token | hidden | hidden | shown | repaired |
| B-F3 | copy at the end of a string of a JSON line | hidden by redactText and redactJsonLine | same | same | repaired (redactAll, which decodes nothing: 1 of 2, V040 2 of 2) |
| B-F4 | quadratic search for a periodic value | 66 / 170 ms at 240 / 480 kB | 60 / 145 | 43 / 88 | repaired (3370bcfe: 973 / 3690 ms) |
| B-F5 | copy with two signs or a control character cut | hidden, all 13 cases and the member form | same | same | repaired |
| B-F6 | document in a string broken | whole | broken | whole | repaired |
| B-F7a | `<a>` shown in redactBlocks, one random text | hidden | hidden | hidden (`<b>` shown) | not reproduced (also not on 3370bcfe) |
| B-F7b | a second run hides more; link code damaged | `redact` changes on the second run; `ESC]8;;` lost | same | stable, `<w>` shown | recorded: card item 1 (second run), docs/API.md and card item 2 (link code) |
| B-F7c | a copy takes the `;` with it | both `;` lost | lost | kept | open |

Note on B-H1: plain `redact` still shows `<v>`, which stands behind a written line end in JSON (KNOWN-MISSES json-string-not-decoded).

Question 6 of that review (wording of two entries of KNOWN-MISSES) is not numbered. By reading, the three sentences of rest-of-an-unquoted-value are corrected and the copies entry was rewritten; not run.

## 20261226_190355 (33e8f53c)

| id | finding | BEFORE | V050 | V040 | status |
|---|---|---|---|---|---|
| C-L1 | rest of a longer secret shows (24 forms) | hidden | hidden | shown | repaired |
| C-L2 | redactJsonLine, code behind the value leaves the copy | hidden | hidden | shown for curl, mysql, openssl | repaired |
| C-L3 | `mysql -pNM=<v>` leaves `<rest>` | hidden | hidden | hidden | repaired |
| C-B1 | written quotes break a document in a string | whole | broken for the `TK: ` form | whole (copies shown) | repaired |
| C-B2 | value with a quote at an end breaks the next line | parses | parses (broken without a name) | broken (kept without a name) | repaired |
| C-B3 | list, exponent, JSON words break the line | parses | broken | broken | repaired |
| C-B4 | number as a tool password breaks the document | parses | parses | parses | repaired (the number copy stays visible: copies entry (2)) |
| C-H1 | ordinary value behind written double quotes hidden elsewhere | hidden | hidden | visible | recorded: docs/API.md "A copy of a hidden value anywhere else in the same text" |
| C-S1 | second run hides `<w>` | `<w>` shown after one run | same | shown, stable | recorded: card item 1 |

## review-dca2752

| id | finding | BEFORE | V050 | V040 | status |
|---|---|---|---|---|---|
| D-B1 | altered piece found further on, `<W>` shown | hidden (redactText, redactDeep) | hidden | hidden | repaired (`redact` on the JSON line shows `<W>` in all four) |
| D-B2 | unclosed quoted value before a link and a written code | hidden | hidden | hidden | repaired |
| D-F1 | hideBoth returns first, `;<S>;` visible | hidden | hidden | no hideBoth | repaired |
| D-F2 | join breaks JSON in a string | result parses | parses | no hideBoth | repaired |
| D-F3 | join leaves half a surrogate pair | well formed | same | no hideBoth | repaired |
| D-F4 | two comments not true | reworded, and latest places make them hold | not checked | not checked | repaired (by reading) |
| D-F5 | two claims of docs/API.md | B1, B2 pass; the link-code case is now named in API.md | same results | not compared | repaired |
| D-time | redactText, 500 places (not a numbered finding) | 0.70 / 1.26 / 2.34 s at 125 / 250 / 500 kB | 0.68 / 1.03 / 2.10 | 0.24 / 0.36 / 0.73 | open: grows with the length, about 3 times V040; the review saw no blocker |

## Not checked

- The 10 MB costs in the prose of cad8a880 (one sshpass word) were not measured; they are no numbered finding.
- redactAnsi was run on none of these inputs: the findings with a minimal input name other functions.
- CPU times are single runs on a shared machine.
- The test suite was not run.
