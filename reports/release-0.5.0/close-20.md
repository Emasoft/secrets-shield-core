I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0. An empty path is an error now: an empty root or an empty `--out` of `scan.ts` and an empty path of `restore.ts` exit 2 and touch no file (`scan/tests/empty-path.test.ts`). `release.ts` and `tools/vendor_into.py` refuse an empty path too. `scan.ts` without a root still means the current folder.
