# secrets-shield-core

A library that hides secrets, payment cards, email addresses and home paths in text. It is TypeScript without dependencies. It runs under [bun](https://bun.sh) and under Node 20 or newer.

```ts
import { redact } from "secrets-shield-core"

const { text, hits } = redact(output)
// text: the input with each secret replaced by a marker such as [JANITOR-REDACTED:github-token]
// hits: how many of each kind, for example { "github-token": 1 }
```

It finds secrets by their form and by the name beside them, and it does not find all of them: `KNOWN-MISSES.md` lists what stays visible. Treat an error as a refusal: do not pass the text on when a call throws.

## Install

Take a fixed version from the [releases](https://github.com/Emasoft/secrets-shield-core/releases), never a branch. The package is not in the npm registry. Replace `X.Y.Z` by the version:

```bash
bun add https://github.com/Emasoft/secrets-shield-core/releases/download/vX.Y.Z/secrets-shield-core-X.Y.Z.tgz
npm install https://github.com/Emasoft/secrets-shield-core/releases/download/vX.Y.Z/secrets-shield-core-X.Y.Z.tgz
```

Each release, from v0.4.4 on, has these files, and for each of them a `.sha256` file that `shasum -a 256 -c` reads:

| File | For |
|---|---|
| `secrets-shield-core-X.Y.Z.tgz` | a project with a package manager |
| `secrets-shield-core.mjs` and `secrets-shield-core.d.mts` | a project that can only import files of its own folder: the whole library in one file, and its types |
| `redact_bridge.mjs` | a program in another language: it starts this file with `node` and sends one JSON request per line |

To ship a copy of the sources inside another repository, with a checksum for each file, see "Vendoring" below.

Under bun the package runs its TypeScript sources. Under Node it runs the JavaScript in `dist/`, which is built from them. `dist/` is in the release file and not in git, so an install from a git address (`github:Emasoft/secrets-shield-core#...`) works under bun only. The package has no dependencies and no install script. The scanner in `scan/` needs bun and is run by its path: `bun node_modules/secrets-shield-core/scan/scan.ts <folder>`.

## What it exports

The full reference, with signatures and the behaviour a consumer can rely on, is `docs/API.md`. `import ... from "secrets-shield-core"` gives the names in this list. Each module can also be imported by its path, such as `secrets-shield-core/core/patterns.ts`.

| Module | Names |
|---|---|
| `core/patterns.ts` | `redact`, `redactText`, `redactJsonLine`, `redactDeep`, `redactBlocks`, `withhold`, `countOf`, `addHits`, `label`, `isSecretFile`, `mark`, `openKeyChars`, type `Hits` |
| `core/ansi.ts` | `redactAnsi` |
| `core/pipeline.ts` | `redactAll`, `isPass`, `PASS_ORDER`, `ALL_PASSES`, types `Pass` and `PassOptions` |
| `core/unlabeled.ts` | `redactUnlabeled`, `UNLABELED_KIND` |
| `core/git-hash.ts` | `isGitHash` |
| `core/cards.ts` | `redactCards`, `findCards`, type `CardSpan` |
| `core/email.ts` | `redactEmails`, `findEmails`, `DEFAULT_EMAIL_OPTIONS`, types `EmailOptions`, `EmailSpan` |
| `core/home.ts` | `redactHome`, type `HomeHits` |
| `core/known.ts` | `buildKnownIndex`, `redactKnown`, `redactKnownDeep`, `MIN_KNOWN_LENGTH`, `KnownIndexError`, types `KnownSecret`, `KnownOptions`, `KnownIndex` |
| `core/marker.ts` | `shieldMarker`, `SHIELD_MARKER`, `UUID_V4` |
| `core/rows.ts` | `isScanned`, `shieldRow`, `withheldRow`, `WITHHELD` |

`redact` is for plain text and `redactText` for text that can hold JSON lines; `redactJsonLine` takes one JSON line, `redactDeep` a JSON value, and `redactAll` adds cards, email addresses and home paths.

- `core/ansi.ts`: `redactAnsi(text)`, for terminal output with ANSI escape codes that will be printed again (colours, menus, popups, links). It returns `{ text, hits }` like `redact`, but nothing is stripped or moved: each on-screen character of a secret becomes `*` (a wide character becomes `**`, a combining mark is dropped), and every escape sequence stays byte for byte. It finds what `redact` finds, also when colour codes cut the secret, apart from the cases listed for it in `KNOWN-MISSES.md`. Give it the whole output: a secret cut between two calls is not found. A secret inside a link address, a window title or a clipboard sequence is not hidden. It reads the text two ways, four when it holds line-drawing output, and once more when an escape may have taken the first letters of a value (that last reading in releases from v0.4.0; from v0.6.0 up to three of them, because a code that was cut off with its numbers counts too, and text with cursor moves is read once more for it). Three loaded runs on a busy machine, before that last reading was added, measured it at 1 to 3 times `redact` on coloured text and boxes, and 4 to 12 times on 256 KB and 1 MB made mostly of drawn rows holding secrets. These are single noisy runs, not a benchmark. In releases from v0.3.0.
  If a secret is found and its place cannot be worked out, every visible character except line breaks, tabs and box-drawing and block-element characters (U+2500 to U+259F) is masked, and `hits` holds `ansi-unlocated`; on one fallback path, letters and symbols drawn by the DEC drawing set also stay.
- `core/unlabeled.ts` is the opt-in pass for long tokens with no name. It is off unless asked: call it, or pass `secrets: { unlabeled: true }` in `PassOptions`, or send `"unlabeled": true` to the bridge. It and `core/git-hash.ts` are in releases from v0.5.0, as `openKeyChars` is.
- `core/redact_bridge.ts` is a script, not a module. It reads one JSON request per stdin line and writes one JSON response per stdout line (a plain `{"t": text}` request redacts; `{"op": "files", "paths": [...]}` answers for each path whether its name is one of a file that usually holds secrets; the operations `home`, `both`, `jsonl`, `all`, `ansi` and `files` are in the comment at the top of the file; `ansi` is in releases from v0.3.0, `files` from v0.5.0). The file `redact_bridge.mjs` of a release is built from it for plain node; the protocol is the same, and a test compares the two byte for byte on a set of requests.
- `scan/scan.ts` is a command-line tool: it scans a tree and optionally redacts it. `scan/release.ts` has `releaseFalsePositive`, `listReleases` and `forgetRelease`, for an agent that must undo a wrong redaction (run by bun, in releases from v0.5.0). The other scan files have no documented library API; the commands and their flags are in `docs/API.md`.

Exported by their modules for tests or helpers, not by the entry point and not a consumer contract: `TOKEN_ORDER`, `applyRule`, `propagates`, `mapStrings`, `stringSpans`, `mapJsonLineStrings` and the other constants and helpers of `core/patterns.ts`. They can change in a release that names the change.

## Compatibility

This is one library, used as a dependency by many projects, so its API is kept standard and documented. The owner's standing order is that a change requested by one project must preserve compatibility and not break the others, and that the maintainer coordinates with the project that asks, to be sure of it. The maintainer applies that as: no removal or rename of an export in the list above, no signature change, and no change to what an existing call hides or leaves visible until each consumer has confirmed it can take the change. A change that alters output is a minor version at least and the release notes name it. The `pattern.source` text of a rule is not a consumer contract, but a consumer test that pins it breaks when it changes, so release notes name such a change.

## Vendoring

Another way to take the library: a copy of its sources inside the other repository, with a checksum for each file. It needs a checkout of this repository.

```bash
tools/vendor_into.py --into <consumer-root> --dir <subpath> --ref <tag|sha>
```

The options `--into`, `--dir` and `--ref` are required. The script copies the files of that tag or commit of this repo into `<consumer-root>/<subpath>` and writes `<subpath>/UPSTREAM.json`: the source, the tag (only when the ref is a tag), the full commit sha and the sha256 of every file. A consumer ships only a read-only check of that pin. The writer stays here, so that no consumer carries a script that writes fetched code into its own tree.

- Everything under `tools/` is skipped, so the writer is never vendored and is not in the pin. Any other entry to be copied that is not a regular file (mode 100644) stops the run before anything is written. With `--only`, entries it does not select are not checked.
- `--only <file-or-folder>` (optional, repeatable) vendors only the named files; a folder entry matches whole path segments (`core/rules` selects `core/rules/ai.ts`, not `core/rules-old/x.ts`). The pin lists only the files copied. An entry that selects no file stops the run before anything is written. Without `--only` every tracked file except `tools/` is vendored, as before.
- Deletion follows the previous `UPSTREAM.json` only: a file it lists that the new ref lacks is deleted, then its parent folders if they are now empty. With no previous pin nothing is deleted, and files that no pin lists (the consumer's own) are never touched.
- The run refuses when `--into` is not a git work tree, when `--dir` is absolute or is not strictly inside `--into`, and when `git status --porcelain` shows anything under the target, because git could not restore uncommitted changes there.

`scan/scan.ts` writes the version of `scan/version.ts` in its summary. A project that holds a copy can set `SHIELD_SCAN_VERSION` to report a version of its own.

## Development

```bash
bun install
bun test
bunx tsc --noEmit -p .
bun tools/build_release.ts <empty folder>
```

The last command builds the files of a release. `core/tests/load/` holds timing probes that need their own harness; bun test does not pick them up. The tests that measure growth or speed (`measureLinear`, `minMs`) count CPU time, not wall-clock time, so waiting for a core on a loaded machine does not count. A verdict of `escaped` means the input was too small to time, not that the code is slow.

## Source layout

- `core/index.ts`: the entry point, with the exports for consumers and no code.
- `core/patterns.ts`: the pure secret detection and redaction, with the redaction marker.
- `core/ansi.ts`: redaction of terminal output that holds ANSI escape codes, without moving anything on screen.
- `core/escape.ts`: the one definition of the terminal codes that `redact` reads past, so a secret cut by such a code or right after one is still hidden: colour codes, erase-line codes (ESC [ digits K), any OSC code (links, titles, clipboard) ended by BEL, ESC backslash or the byte 0x9c, the charset switch ESC ( B, and all of these written as text (`\u001b`, `\U001B`, `\x1b`, `\033`, `\e`; links and ESC ( B written as text from v0.5.0, the rest from v0.4.0). Not among them: cursor moves, erase-display (ESC [ n J), the one-byte CSI and other charset designators (`terminal-code-gaps` in `KNOWN-MISSES.md`).
- `core/pipeline.ts`: `redactAll`, which owns the order of the passes (secrets, payment cards, email addresses, home paths).
- `core/cards.ts`: the payment card pass.
- `core/tool-contexts.ts`: where a tool argument, a netrc entry, a `config set` or a URL query takes a password. `core/tool-commands.ts` reads the arguments of the tools and `core/shell-words.ts` the shell words.
- `core/unlabeled.ts`: the opt-in pass for long tokens that have no name.
- `core/git-hash.ts`: tells a git object id from another hex string by its context.
- `core/credential-files.ts`: where a value stands that only the format of a file marks (`.pgpass`, Docker, `.npmrc`).
- `core/long-runs.ts`: the second try for a text with a run of millions of characters, on which Node gives up.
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
