# Review 7569a6ff..fc661667, core/patterns.ts

Blockers: 0. Other faults: 1 (an old mark is credited twice inside hideBoth; reached through redactJsonLine, but no public count fell below the number of new marks).

## Targeted public run, added after the first version of this report (/tmp/rev40/public.ts, out3.txt)
- Old mark glued to a secret of the same kind, 8 secret forms, 6 codes, 7 beginnings, 5 ends. 7,596 of 30,240 inputs run through redactJsonLine and redactText each; stopped at its cap of 30 s CPU (user + system).
- Zero total with something hidden: 0. Text differences from the version before: 0.
- The double credit of fault 1 came up in 70 inputs, redactJsonLine only, for example `password=[M:openai-key]sk-<V>\u001b(<V>`. In none of them was the count below the number of new marks.
- 895 lower counts, redactJsonLine only: in each the version before counted MORE than the new marks (an over-count), and the count now is not below them. 129 of these are below the count of v0.4.0. The 93 lower counts of run 2 are over-counts of the version before by the same test.

## Fault 1: an old mark that `first` still shows is credited twice (hideBoth, core/patterns.ts:1922)
- `kept` starts as `group.own`, which already holds each old mark that `first` shows. The new loop pushes the old mark again whenever `count(group.other, each) > count(group.own, each)`. That is also true when `other` has the old mark plus a NEW secret of the same kind.
- Direct call: before = first = `[M:k]<V>`, second = `[M:k][M:k]`. Text the same in both versions, <V> hidden. hits: before 1, now 0. With a mark of another kind, or a space between mark and value: 1 and 1, right.
- The push also runs once per old mark, not once per missing one, so several old marks can swallow several finds.
- Random direct calls: 21,035 of 462,849 had `first` unchanged, a changed text, hits > 0 before and 0 now. Those inputs are synthetic; marks may swallow neighbours.
- Smallest fix (not run): for each kind push only `max(0, old marks of the kind in the group - count(group.own, kind))`. Where `first` swallowed the old mark under a new mark of the same kind this counts one too many, as before the diff.

### Why no blocker: no zero total from the public functions (by reading)
- redactJsonLine (2180-2208): if the walks before hideBothStrings hid nothing, `out` is `line` and `found` is empty. The second reading is then the same call, redactInto(line, .., true), as the raw pass that found nothing. It returns `line`, and hideBothStrings returns `first`. So hideBoth hides something only when hits > 0 already.
- hideOriginals runs only when `old !== line` (readJsonLines) and only for strings where `now !== decoded`: an earlier walk hid and counted something. So the `countOf(hits) === 0` exits of redactDeep cannot return the original because of this diff.
- Script: 0 zero totals, and 0 cases with fewer hits than new marks where the count fell. The total can still be too low in theory; no public input found.

## Exemption: gone, nothing else removed
- applyRuleFrom against dca2752 (lines 1-345 compared): only `at` is computed before the `after` test instead of inside it. Same condition, same result. The extra work is one groups.find per match.
- FILE_EXTENSION, isCutFileName, keysOutsideNames and the `keys` variable are gone, with no use left in core/. isLowercaseSlug stays; propagates uses it. The openaiKey48 import and its place in TOKENS are the same.

## hideBoth: same text
- By reading: cover character, covered text, stretches, groups and `isMore` are computed as before. `kept` and `old` feed only `hits`. hideBothStrings does not branch on the counts.
- Direct calls, old marks of the same and another kind, with and without codes: 33,512 + 462,849, 0 text differences.
- Public functions, before against now:
  - run 1: 17,091 lines through redactJsonLine and redactText each, no cut names: 0 text differences.
  - run 2: 10,450 lines each, with cut names, old marks and codes: 2,491 differences each, all in texts with `...sk-<words>.md`. Not checked: that nothing outside the name changed in those.
  - run 2: 93 lower counts, redactJsonLine only, all still at least the number of new marks.
- 0 lines of broken JSON, 0 values shown that v0.4.0 or the version before hid (both runs).

## Limits
- redactBlocks, redactDeep on objects, and redactAll: read or not touched by the diff, not run. No test suite run.
- v0.4.0 (/tmp/ssc-rel040b) was called in runs 1 and 2 for the "secret shows" check: whole planted values only, not parts of one. JSON: the new output was parsed; v0.4.0 was not needed, nothing broke.
- CPU: run 1 capped at 6 s wall plus 24 s user CPU, run 2 at 33 s user CPU; system time was not capped or measured in those two. Wall time was minutes, on a host at load 205 or more beside the release check.
- Direct calls used copies of the frozen folders with one export line added (/tmp/rev40/v38, v40); v40 later got a counter at line 1922. Frozen folders unchanged.
- Tool rules broken: export.ts and direct.ts written with a shell heredoc, and export.ts appended the export lines with bun. target.ts and this report were piped from a heredoc into fastedit create. grep and sed filtered tldr output; `grep -ac` counted lines; one grep polled a task output file; plain diff compared tldr output.
- Scripts and output: /tmp/rev40/direct.ts, out.txt, target.ts, out2.txt, public.ts, out3.txt.
