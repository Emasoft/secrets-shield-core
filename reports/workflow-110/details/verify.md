# #110: second run of the findings called open

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

NEW = NEW, BEFORE = BEFORE (no #110 pass), V050 and V040 = the released trees. `<v>` is a made-up value.

## Verdict

39 findings run: 38 open, 1 recorded (faf6-S2b). All 39 show on NEW today, several in a narrower or different form than claimed (below). For the 38, no KNOWN-MISSES.md entry, item of issue #110 or card TRDD-4W9L14BF, or docs/API.md line was found whose shape names the same input and entry point.

`drafts/api.md` and `drafts/known-miss.md` are not in the NEW tree, so they do not count as a record.

## Scripts and checks

- `verify.ts light` -> `verify-light.txt`. Planted difference: a fake version that hides nothing and one that hides everything; seen on 149 of 149 cases.
- `verify.ts speed <f1|f2|new1|rd|dtime>` -> `verify-speed.txt`. Planted difference: `f1-noword` and `new1-noword` only (same length without the word, fast). The f2, rd and dtime timings have no planted control.
- `verify.ts scan` -> `verify-scan.txt`. `verify.ts node` (builds in `verify-node/`).
- `verify-before/` is a copy made here (BEFORE core beside the NEW scan folder) so the planner could run on BEFORE. It holds copied test files; a test run rooted at the repository could pick them up.
- `verify-probe/` holds one-off probes.
- The first timing runs overlapped (up to four processes). `verify-speed.txt` is a sequential rerun on a shared machine; the last dtime size there ran on NEW only, so the 500 kB figures below come from the earlier run.
- NEW's `redact` over this file, `verify-light.txt` and the two other outputs changes no line; in `verify.ts` it changes only the F9b fixture line.

## Where the run differs from the claim

| id | what the run shows |
|---|---|
| leak-1 | Only `redactText` and `redactDeep`. Needs `<w>` of 10+ characters and `<B>` without `=` padding (controls: 9 characters or padded, all four show). V050 hides it too, so it is also a loss against 0.5.0. V040 shows it. |
| leak-2 | Only `redactJsonLine`. V050 hides, V040 shows. The new span takes the ESC code (run); that BEFORE keeps it at that stage was not traced by me. |
| F6 | Bare `_password` with a non-ASCII letter or tab is HIDDEN by all four. It shows behind a registry (`//host/:_password`), where the same form with ASCII is hidden by NEW. `npm config set ... _password` is hidden by NEW, BEFORE and V050; V040 shows. |
| F7 | The `\/` form shows through `redact` only on NEW. |
| F10 | Both parts show: overlap leaves 9 of 10 lines (BEFORE 10), and a following line `done`, `EOF1`, `else` or `kind` is taken. |
| R1-1.4e | The blank is not the cause: the next value shows without it too. It is hidden with no label, and with `<` before the label. |
| R1-1.5 | BEFORE and V040 show it, so the #110 pass is not the cause. V050 hides it, through `redactText` and `redactDeep` only. |
| c96-F2 | V040 hides the first part and shows the second, in both forms; the claim says V040 shows both (written) and all four show both (real bytes). |
| 3370-F5.rJ | The quote alone cuts; `&` alone is hidden by NEW. |
| faf6-L4a | On V050 and V040 the member itself also shows. |
| faf6-S2b | Recorded. The test "the counter says of a hidden number what the planner says" (scan/tests/jsonl.test.ts:187-193) pins a null plan for these two line forms, and the comment at scan/jsonl.ts:430 says no such file is written. KNOWN-MISSES.md has no entry. The null plan shows on all four; the worker was not run. |

Duplicates: F1 = NEW-1 (one cause). 3370-F7d = B-F7c. F8 at 48 columns = base64-key-wrapped-under-60. pgpass-indented repeats a row of F5.

## Worth fixing first (my judgement)

1. F1/NEW-1 and F2: they break the issue's own bar "time in proportion to the length". F1: 0.6 / 2.3 / 9.8 s at 25 / 50 / 100 KB against 9-33 ms on BEFORE. F2: 0.1 / 0.4 / 1.3 / 5.0 s at 50-400 KB against 16-109 ms.
2. Forms a real tool writes that stay visible: F7, F6, F5, behind-equals, F4, R1-2.2a.
3. False hits on ordinary text: F9a (16 of 16 words hidden, copies spread), F9b (5 of 5). The issue's bar on false hits was not measured here.
4. leak-1 and leak-2 break the project rule "no change may show what BEFORE hides", but only on reduced fuzz texts.

## Each finding

Result: S = shows, H = hidden, through the functions the claim names. "nearest" does not name the case. "real?" is my judgement, not a run.

| id | NEW / BEFORE / V050 / V040 | record | real? |
|---|---|---|---|
| leak-1 | S / H / H / S | none | no, fuzz text |
| leak-2 | S / H / H / S | none | no, fuzz text |
| F1 | slow / fast / fast / fast | none | rare: a long backslash run; any word like "author" passes the guard |
| F2 | slow / fast / fast / fast | none | unlikely |
| F3 | S / S / S / S | none | rare: YAML inside a block |
| F4 | S in all 9 forms x 4 | none | yes: comment, diff, numbered lines |
| F5 | quote: head H, tail S / S / S / S; rest S x 4 | nearest: issue, "a whole line" | yes |
| F6 | S x 4 | none | yes |
| F7 | S x 4 | none | yes |
| F8 | part S / all S / all S / all S | none (draft only) | mixed |
| F9a | changed / same / same / same | none | yes: CI workflow secrets block |
| F9b | changed / same / same / same | nearest: issue, other ports need a strong value | rare |
| F9c | changed / same / same / same | none | rare; a scanner script's grep is one |
| F10 | see above | none | overlap contrived |
| under-60 | 1 line H, rest S / S / S / S | none (draft only) | rare: tools wrap at 64 or 76 |
| behind-equals | S x 4 | none (draft only) | yes |
| short-last-line | S 4 chars / whole / whole / whole | none (draft only) | yes, tiny |
| pgpass-indented | S x 4 | nearest: issue, "a whole line"; draft | yes |
| NODE-long-run | throws / throws / H / H (5,625,000 and 16,000,000; 5,500,000 passes on all) | none | rare |
| faf6-L4a | S x 4 | none; API.md says a cut by a code is hidden | rare |
| faf6-L4b | S x 4 | nearest: prop-json-decoded-form | no: tab in a URL password |
| c96-F2 | second part S x 4 (redactAnsi hides the written form on NEW, BEFORE, V050) | nearest: password-behind-a-broken-off-link and card item 18 (same mechanism, but their shape is a URL password or token in a JSON line); real bytes: terminal-code-gaps | no |
| faf6-S2b | null plan x 4 | RECORDED: test and code comment above | no, fuzz shape |
| faf6-S2a | count/plan: 2/1, 2/1, 1/1, 1/1 | none | no, fuzz shape |
| NEW-1 | 0.6 / 2.3 / 9.4 s; BEFORE 19-71 ms; V050 6-19 ms; V040 4-14 ms | none | as F1 |
| R1-1.1t | S x 4 | nearest: json-string-not-decoded (not the copy) | yes |
| R1-1.4e | S x 4 | none | possible |
| R1-1.5 | S / S / H in rT, rD / S | nearest: value-before-a-glued-secret | no |
| R1-2.1 | redactDeep S, redactJsonLine H, x 4 | none (the six gitlab-session-cookie entries and known-object-key read) | no |
| R1-2.2a | redactDeep S, redactJsonLine H, x 4 | nearest: gitlab-session-cookie-fields-beyond-span (text only) | yes: cookie export |
| R1-5.2 | 3,200 members: 308 / 300 / 98 / 54 ms; linear | none | yes, cost only |
| X1 | r, rT, rD S, rJL H, x 4 | nearest: curl-after-an-open-quote | possible |
| R3-noteA | S x 4 | nearest: API.md calls section, card item 14 (the beginning stays) | mostly test code |
| 3370-F5.rJ | second part S x 4 | nearest: inline-value-cut-at-terminator (its class lists a quote; shape is an assignment) | possible |
| 3370-F7d | loses ";" / loses / loses / keeps (and shows the netrc value) | none | rare, cosmetic |
| 4345-3b | S x 4 | none; API.md says such a number becomes a marker (not with a blank) | list shape rare; the blank is what json.dumps writes |
| B-H5a | one copy S / one / one / both | nearest: cookie-value-partly-a-marker | no: input holds a mark |
| B-F7c | as 3370-F7d | none | rare, cosmetic |
| D-time | 500 kB: 3.0 / 2.9 / 2.6 / 1.0 s; linear | nearest: card item 3 | cost only |

Proposals carried over from the finding agents were not tried by me.
