# secrets-shield-core

The secret, payment-card, email and home-path redaction core shared by ai-maestro-janitor and reports-sanitizer-plugin.

- `core/`: the redaction passes (token rules under `core/rules/`, payment cards, email, home paths), the pipeline that runs them in a fixed order, and the known-value matcher. The engine only: the janitor's Claude Code mod registration stays in ai-maestro-janitor.
- `scan/`: the file scanner and in-place redactor built on the core (vault, restore, JSONL handling, write guard).
- `docs/API.md`: the reference of every export a consumer may import, with signatures and behaviour.
- `KNOWN-MISSES.md`: the secrets the shield knowingly does not hide; its entries are pinned by tests in `core/tests/`.

It is TypeScript, run by [bun](https://bun.sh). There is no build step.

## Tests

```bash
bun test
```

The tests import `claude-code/testing`, a module only the claude binary provides. `tsconfig.json` maps it to `test-support/claude-code-testing.ts`, which re-exports `describe`, `expect` and `mock` from `bun:test` and wraps `test` so the host's `{ timeoutMs }` option becomes bun's `{ timeout }`. `core/tests/load/` holds timing probes that need their own harness; bun test does not pick them up. `bunx tsc --noEmit -p .` reports no errors. The tests that measure growth or speed (`measureLinear`, `minMs`) count CPU time, not wall-clock time, so waiting for a core on a loaded machine does not count. A verdict of `escaped` means the input was too small to time, not that the code is slow.

The janitor's host-bound tests (`shield.test.ts`, `json-text.test.ts`) are not part of this repo; they are expected to run under the Claude host; not verified here.

## Public API and compatibility

The full reference, with signatures and the behaviour a consumer can rely on, is `docs/API.md`. Export names read from the source at the version in `package.json`. This is the 0.5.0 line: `package.json` and `VERSION` in `scan/version.ts` both say 0.5.0.

Exports intended for consumers (no consumer has yet confirmed which of these it imports):
- `core/patterns.ts`: `redact`, `redactText`, `redactJsonLine`, `redactDeep`, `redactBlocks`, `withhold`, `countOf`, `addHits`, `label`, `isSecretFile`, `mark`, `openKeyChars` (from v0.5.0) and the type `Hits`.
- `core/ansi.ts`: `redactAnsi(text)`, for terminal output with ANSI escape codes that will be printed again (colours, menus, popups, links). It returns `{ text, hits }` like `redact`, but nothing is stripped or moved: each on-screen character of a secret becomes `*` (a wide character becomes `**`, a combining mark is dropped), and every escape sequence stays byte for byte. It finds what `redact` finds, also when colour codes cut the secret, apart from the cases listed for it in `KNOWN-MISSES.md`. Give it the whole output: a secret cut between two calls is not found. A secret inside a link address, a window title or a clipboard sequence is not hidden. It reads the text two ways, four when it holds line-drawing output, and once more when an escape may have taken the first letters of a value (that last reading in releases from v0.4.0). Three loaded runs on a busy machine, before that last reading was added, measured it at 1 to 3 times `redact` on coloured text and boxes, and 4 to 12 times on 256 KB and 1 MB made mostly of drawn rows holding secrets. These are single noisy runs, not a benchmark. In releases from v0.3.0.
  If a secret is found and its place cannot be worked out, every visible character except line breaks, tabs and box-drawing and block-element characters (U+2500 to U+259F) is masked, and `hits` holds `ansi-unlocated`; on one fallback path, letters and symbols drawn by the DEC drawing set also stay.
- `core/pipeline.ts`: `redactAll`, `isPass`, `PASS_ORDER`, `ALL_PASSES`, and the types `Pass` and `PassOptions`. `core/unlabeled.ts`: `redactUnlabeled` and `UNLABELED_KIND`, the opt-in pass for long tokens with no name (off unless asked; also `secrets: { unlabeled: true }` in `PassOptions` and `"unlabeled": true` in the bridge). `core/git-hash.ts`: `isGitHash`. In releases from v0.5.0.
- `core/cards.ts`: `redactCards` (and `findCards`, `CardSpan`). `core/email.ts`: `redactEmails` (and `findEmails`, `EmailOptions`, `EmailSpan`, `DEFAULT_EMAIL_OPTIONS`). `core/home.ts`: `redactHome` and the type `HomeHits`.
- `core/known.ts`: `buildKnownIndex`, `redactKnown`, `redactKnownDeep`, `MIN_KNOWN_LENGTH` and the types `KnownSecret`, `KnownOptions`, `KnownIndex`, `KnownIndexError`. `core/marker.ts`: `shieldMarker`, `SHIELD_MARKER`, `UUID_V4`. `core/rows.ts`: `isScanned`, `shieldRow`, `withheldRow`, `WITHHELD`.
- `core/redact_bridge.ts`: a script run by bun, not a module. It reads one JSON request per stdin line and writes one JSON response per stdout line (a plain `{"t": text}` request redacts; `{"op": "files", "paths": [...]}` answers for each path whether its name is one of a file that usually holds secrets; the operations `home`, `both`, `jsonl`, `all`, `ansi` and `files` are in the comment at the top of the file; `ansi` is in releases from v0.3.0, `files` from v0.5.0). It exports nothing. From v0.2.1 a file for plain node is built from it with `bun build core/redact_bridge.ts --target=node --format=esm --outfile redact_bridge.mjs`, and the release carries that file as the asset `redact_bridge.mjs` with a `.sha256` file; the protocol is the same, and a test compares the two byte for byte on a set of requests.
- `scan/scan.ts`: a command-line tool (scan a tree, optionally redact it). `scan/release.ts`: `releaseFalsePositive`, `listReleases` and `forgetRelease`, for an agent that must undo a wrong redaction (run by bun, in releases from v0.5.0). The other scan files have no documented library API; the commands and their flags are in `docs/API.md`.

Exported for tests or helpers, not a consumer contract: `TOKEN_ORDER`, `applyRule`, `propagates`, `mapStrings`, `stringSpans`, `mapJsonLineStrings` and the other constants and helpers exported from `core/patterns.ts`. They can change in a release that names the change.

Compatibility. This is one library, used as a dependency by many of the owner's projects, so its API is kept standard and documented. The owner's standing order is that a change requested by one project must preserve compatibility and not break the others, and that the maintainer coordinates with the project that asks, to be sure of it. The maintainer applies that as: no removal or rename of an export in the list above, no signature change, and no change to what an existing call hides or leaves visible until each consumer has confirmed it can take the change. A change that alters output is a minor version at least and the release notes name it. The `pattern.source` text of a rule is not a consumer contract, but a consumer test that pins it breaks when it changes, so release notes name such a change.

## Using it

Consumers use a released version of this library instead of keeping their own diverging copy. Pin an exact tag (for example `v0.5.0`), never a branch. Each release has an archive of the sources with a `.sha256` file, built by `bun pm pack` from the `files` list in `package.json`. A Claude Code mod can import only files inside its own plugin folder, so such a consumer keeps a pinned, checksum-verified copy of the release in its tree; `tools/vendor_into.py` writes that copy and its `UPSTREAM.json` pin (below). `scan/scan.ts` writes the version of `scan/version.ts` in its summary. A `.claude-plugin/plugin.json` at the root of the sources takes its place when present, and `SHIELD_SCAN_VERSION` overrides both.

## Vendoring into a consumer

```bash
tools/vendor_into.py --into <consumer-root> --dir <subpath> --ref <tag|sha>
```

The options `--into`, `--dir` and `--ref` are required. The script copies the files of that tag or commit of this repo into `<consumer-root>/<subpath>` and writes `<subpath>/UPSTREAM.json`: the source, the tag (only when the ref is a tag), the full commit sha and the sha256 of every file. Consumers ship only a read-only check of that pin; the writer stays here because CPV rule RC-164 forbids a plugin script that writes fetched code into its own tree.

- Everything under `tools/` is skipped, so the writer is never vendored and is not in the pin. Any other entry to be copied that is not a regular file (mode 100644) stops the run before anything is written. With `--only`, entries it does not select are not checked.
- `--only <file-or-folder>` (optional, repeatable) vendors only the named files; a folder entry matches whole path segments (`core/rules` selects `core/rules/ai.ts`, not `core/rules-old/x.ts`). The pin lists only the files copied. An entry that selects no file stops the run before anything is written. Without `--only` every tracked file except `tools/` is vendored, as before.
- Deletion follows the previous `UPSTREAM.json` only: a file it lists that the new ref lacks is deleted, then its parent folders if they are now empty. With no previous pin nothing is deleted, and files that no pin lists (the consumer's own) are never touched.
- The run refuses when `--into` is not a git work tree, when `--dir` is absolute or is not strictly inside `--into`, and when `git status --porcelain` shows anything under the target, because git could not restore uncommitted changes there.

## Source layout

- `core/patterns.ts`: the pure secret detection and redaction, with the redaction marker.
- `core/ansi.ts`: redaction of terminal output that holds ANSI escape codes, without moving anything on screen.
- `core/escape.ts`: the one definition of the terminal codes that `redact` reads past, so a secret cut by such a code or right after one is still hidden: colour codes, erase-line codes (ESC [ digits K), any OSC code (links, titles, clipboard) ended by BEL, ESC backslash or the byte 0x9c, the charset switch ESC ( B, and all of these written as text (`\u001b`, `\U001B`, `\x1b`, `\033`, `\e`; links and ESC ( B written as text from v0.5.0, the rest from v0.4.0). Not among them: cursor moves, erase-display (ESC [ n J), the one-byte CSI and other charset designators (`terminal-code-gaps` in `KNOWN-MISSES.md`).
- `core/pipeline.ts`: `redactAll`, which owns the order of the passes (secrets, payment cards, email addresses, home paths).
- `core/cards.ts`: the payment card pass.
- `core/tool-contexts.ts`: where a tool argument, a netrc entry, a `config set` or a URL query takes a password. `core/tool-commands.ts` reads the arguments of the tools and `core/shell-words.ts` the shell words.
- `core/unlabeled.ts`: the opt-in pass for long tokens that have no name.
- `core/git-hash.ts`: tells a git object id from another hex string by its context.
- `core/email.ts`: the email address pass.
- `core/home.ts`: the rewrite of home directory paths and Claude project slugs.
- `core/known.ts`: replaces every copy of a value the vault keeps with the vault marker of that value.
- `core/marker.ts`: the one grammar of the vault marker.
- `core/rows.ts`: which conversation rows are scanned, and the row stored instead.
- `core/redact_bridge.ts`: the line-JSON bridge for callers that are not TypeScript.
- `core/rules/ai.ts`: rules for Anthropic, OpenAI and Hugging Face keys.
- `core/rules/cloud.ts`: rules for cloud provider keys (AWS, Google, DigitalOcean).
- `core/rules/code-hosts.ts`: rules for GitHub and GitLab tokens and the GitLab session cookie.
- `core/rules/dev-services.ts`: rules for npm, PyPI, Docker and SendGrid tokens, XML passwords and .npmrc auth tokens.
- `core/rules/key-material.ts`: rules for bearer and authorization values, JSON Web Tokens, PEM private keys and SSH public keys.
- `core/rules/messaging-payments.ts`: rules for Slack tokens and webhooks and Stripe keys.
- `core/rules/rule.ts`: the type of one redaction rule.
- `scan/fileset.ts`: the file walk that decides which files are scanned and which are skipped.
- `scan/jsonl.ts`: the JSON-aware planner for .jsonl and .ndjson files.
- `scan/redact.ts`: the pure planner that redacts one file, with the alignment, the sweep, the marker text and the restore check.
- `scan/restore.ts`: puts vaulted values back in place of their markers.
- `scan/scan.ts`: the scan command line; it writes one JSON line per finding and, with `--redact`, redacts the files.
- `scan/vault.ts`: the vault, a plain-text SQLite file of the redacted values, with list and delete commands, and the record of released values.
- `scan/release.ts`: undoes a false positive by the id of its marker, and records that the value is not a secret in those files.
- `scan/version.ts`: the version of this copy of the sources.
- `scan/worker.ts`: the child process that scans one file at a time and redacts it when the job asks; the driver kills it at the per-file limit.
- `scan/writeguard.ts`: the checks before a write and the atomic write itself.

## Licence

MIT, see `LICENSE`. Derived from secret-shield 1.0.0 of awesome-claude-mods; see `NOTICE` for the upstream source, the changes and the rules taken from other projects.
