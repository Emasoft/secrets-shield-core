# Programs of the independent reviews

Each folder is one round of a review in `reports/reviews/`. The programs build texts with made-up secrets, run them through several versions of the library, and print where a newer version shows more than an older one, breaks a document or gets slow. They are working notes of the reviewers. Before a release, take the newest round that fits the question and point it at the new code.

## Run one

The versions are folders, one per version, and `VERSIONS` names the folder that holds them. The file `lib.ts` of a round (`lib2.ts` in r11) lists which ones it loads. Round 6 and a few programs of other rounds name them themselves.

```bash
mkdir -p <versions>/rc9
git archive v0.5.0-rc9 | tar -x -C <versions>/rc9
VERSIONS=<versions> bun tools/checks/reviews/r18/h1.ts
```

Programs that take arguments read them from `process.argv` near the top: mostly a seed, then the seconds to run.

| Folder name | Version |
|---|---|
| rel040b | v0.4.0 |
| rc8, rc9 | v0.5.0-rc8, v0.5.0-rc9 |
| v5 | v0.5.0-rc10 |
| vp | 3370bcfe |
| r11 | cad8a880 |
| k7 | faf6dffa |
| vb | ff887e3e with one changed line |
| next | d9dff0a3 |
| b36 | 8c4ddba7 |
| final46, r09old | 90aa3caa |
| final44 | v0.5.0-rc8 |
| r09new | 4345d9ff |
| r06new, r06old | 06ba3574 and the commit before it |
| 1474769d, c96a36d0, 524215f1 | the commit of that name |

Not known any more: k3 (r13b), vu (r12c). k5 (r14b, r16) was the state under review in read-d997684b, which names three commits; the last one is 0bd0ad4a. Any newer version can take the place of the one under review.

| Round | Review |
|---|---|
| r06 | read-06ba3574 |
| r10 | read-1474769d |
| r11 | read-c96a36d0, read-524215f1 |
| r13b | read-c1b4f396-e00e0906 |
| r14b | read-d997684b |
| r15 | read-ff887e3e |
| r16 | read-faf6dffa |
| r17 | read-3370bcfe |
| r18 | read-cad8a880 |

r09 and r12c are not named in a review.

`r29/` holds the programs of 2026-12-25 for the rule of #29 (a quoted value with blanks at its ends), which comes with 0.6.0. They take the versions from `recheck/versions.ts`, so set `VERSIONS` as for the second run.

## The second run of all findings

`recheck/` holds the programs of 2027-01-02. They run the findings of the 19 reviews in `reports/reviews/` against this checkout and three older versions, and say for each input what shows. Run them before 0.6.0 and compare with `recheck/expected/`, which was made on 2027-01-02: each line that differs is a finding that changed, but for the times. The result is in `reports/workflow-110/`.

```bash
for v in 62f197ed:62f197ed 832b6f55:v050 v0.4.0:rel040b; do
  mkdir -p <versions>/${v#*:}; git archive ${v%:*} | tar -x -C <versions>/${v#*:}
done
export VERSIONS=<versions>
bun tools/checks/reviews/recheck/recheck-1.ts          # the same for 2, 3 and 4
bun tools/checks/reviews/recheck/recheck-4.ts probe    # and: entry
bun tools/checks/reviews/recheck/recheck-5.ts A        # and: B, C, D
bun tools/checks/reviews/recheck/verify.ts light       # and: scan, speed <f1|f2|new1|rd|dtime>
bun tools/checks/reviews/recheck/attack-110/a.ts       # 82 ordinary texts, 10 of them change; b.ts: 108 forms of credential files
```

`recheck/notes/` holds the smaller programs of the same day, as they were: those that traced the losses of the first version of #110 (`cause`, `verify-cause`), its attack (`attack`) and single probes. They name their versions with the word `VERSIONS` in the path. Replace it by your folder before you run one; `c938f4b8` is the first version. `verify-cause` is that version with `notes/verify-cause/repair.diff` applied (`patch -p1`). The paths were rewritten when the programs were saved here. After that only `verify-cause/hits.ts` was run.

`NEW` in the outputs is this checkout, `BEFORE` is `next` without the rules of #110, `V050` and `V040` are the two release lines. `verify.ts node` needs the four versions of `core/patterns.ts` built for Node (`bun build --target=node --format=esm`) in the folder that `BUILT` names.

## Changed copies of the library

About 20 programs also load a copy of the library with one to four changed lines, mostly an added export or one change taken back. The copies are not stored, only the changes. Make them before you run such a program:

```bash
mkdir -p tools/checks/reviews/r18/x/new
git archive fee116d2 core ':!core/tests' | tar -x -C tools/checks/reviews/r18/x/new
patch -p1 -d tools/checks/reviews/r18/x/new < tools/checks/reviews/r18/new.patch
```

| Folder | Commit | Patch |
|---|---|---|
| `r11/inst` | 524215f1 | `r11/inst.patch` |
| `r13b/noA` | 36f87d7f | `r13b/noA.patch` |
| `r13b/noB` | 36f87d7f | `r13b/noB.patch` |
| `r17/x/colon` | 3370bcfe | `r17/colon.patch` |
| `r17/x/dbg` | 3370bcfe | `r17/dbg.patch` |
| `r17/x/new` | 3370bcfe | `r17/new.patch` |
| `r17/x/prev` | 3a84a567 | `r17/prev.patch` |
| `r17/x/rc10` | 2a7a3a40 | `r17/rc10.patch` |
| `r18/x/ends` | fee116d2 | `r18/ends.patch` |
| `r18/x/eq` | fee116d2 | `r18/eq.patch` |
| `r18/x/new` | fee116d2 | `r18/new.patch` |
| `r18/x/noq` | fee116d2 | `r18/noq.patch` |
| `r18/x/old` | 3370bcfe | `r18/old.patch` |
| `r18/x/old2` | 3370bcfe | `r18/old2.patch` |
| `r18/x/rc10` | 2a7a3a40 | `r18/rc10.patch` |

Leave the tests out as shown: `bun test core/tests` would run those of the copies too, and some fail there. `r18/h7.ts` is the same program as `r17/h7.ts` and also loads `x/colon`, `x/rc10` and `x/new`: for `colon` take the patch of r17. Do not commit these folders. `r16/nodethrow.mjs` wants the library of each version, built with `bun build core/patterns.ts --target=node --format=esm`, in `r16/nodebuild/`. Programs that read `list-*.txt`, `a-*.json` or `raw-finds.jsonl` work on the output of an earlier program or on a list of files of your own.

Words that a secret scanner looks for are written with character escapes (`passw\x6frd`). The compiled programs are the same as before that change.

After the move to this repository `r18/h1.ts` was run against six versions. The others were checked for syntax only.
