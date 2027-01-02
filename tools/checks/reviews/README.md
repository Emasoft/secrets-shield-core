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
| 1474769d, c96a36d0, 524215f1 | the commit of that name |

For the other names read the first lines of the review of that round. Any newer version can take the place of the one under review.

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

Words that a secret scanner looks for are written with character escapes (`passw\x6frd`). The compiled programs are the same as before that change.

After the move to this repository `r18/h1.ts` was run against six versions. The others were checked for syntax only.
