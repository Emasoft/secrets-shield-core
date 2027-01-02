I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0, by request:

1. **Git hash by context.** `isGitHash(value, before)` is true only when a value of 40 or 64 lowercase hex digits follows words that say so, such as `commit` or `git show`. The length alone is never enough. `redact` has no rule for a bare hex string, so it leaves a commit id.
2. **A stored string as a hint.** This is a choice of the caller, not the default. `buildKnownIndex` still hides every stored value of 8 characters or more. With `skipLabels: true` it leaves out values made only of words such as `password` or `client-secret`, and with `isReleased` the values that were released.
3. **Removing a wrongly stored string.** `scan/release.ts` takes the id of a marker, puts the value back into the files, and records the release as a file path and a sha256, with the time and an optional reason, never the value. It then deletes the row of the vault, unless a marker of it is left or may be left; the result says why (`rowKept`). With `delete-unconfirmed` a scan was running: run `bun scan/vault.ts delete <uuid>` when it has ended. The answer `not found` with exit 1 is normal then: the row is gone already, and the call removes the last trace of the value from the vault file. It is a dry run unless `--apply` is given. A release counts for one file, and `--forget` takes it back.

After a release the match is on the exact text that was redacted: if later edits change what a rule captures, the value is hidden again.
