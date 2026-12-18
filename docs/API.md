# secrets-shield-core: API reference

This is the reference for the exports a consumer may import. Signatures are copied from the source at the version in `package.json`. The compatibility rule that governs them is in the README, section "Public API and compatibility".

Conventions that hold for every function below:

- **Pure.** No function reads the environment, the file system or the clock, and none prints. The only exceptions are the `scan/` files, which are a command-line tool and have no library API.
- **`hits`** is a `Record<string, number>`: the kind of each thing hidden and how many were hidden. `countOf(hits)` is the total. An empty `hits` means the text came back unchanged.
- **Markers.** The secret rules in `core/patterns.ts` write `[JANITOR-REDACTED:<kind>]` (`mark(kind)`). The vault of `scan/` writes `[REDACTED-BY-SECRET-SHIELD. Type: <kind>. ID: <uuid>]` (`shieldMarker`). Both are plain text; neither contains the secret.
- **Idempotent.** Running a function on its own output hides nothing more and counts nothing, except where an entry below says otherwise.
- **Linear time.** Every pass is written to run in time linear in the text. A consumer that vendors this core is subject to the CPV `REGEX_DOS` rule, so a rule never holds a quantified group that holds a quantifier.
- **What is not hidden** is listed in `KNOWN-MISSES.md`, each entry pinned by a test. A value the shield leaves visible is a documented limit, not an undefined behaviour.

## core/patterns.ts: secrets

| Export | Signature | What it does |
|---|---|---|
| `redact` | `(text: string) => { text: string; hits: Hits }` | Hides every secret the rules find in `text`: tokens by vendor shape, `name=value` and `name: value` assignments (at the start of a line and in the middle of one), connection-string keys, URL passwords, private keys, bearer values. The one function every other helper builds on. |
| `redactText` | `(text: string) => { text: string; hits: Hits }` | `redact`, then the strings of each line that is a JSON object or array, read as JSON. Use it for text that may hold JSON lines. |
| `redactJsonLine` | `(line: string) => { text: string; hits: Hits }` | For one JSONL line: finds a secret behind a JSON escape too, and returns a line that still parses when the input parsed. A line that is not JSON goes through `redact`. |
| `redactDeep` | `(value: unknown) => { value: unknown; hits: Hits }` | Redacts every string inside a plain JSON value (a tool result), keeping its shape. The value itself comes back when nothing was hidden. A value hidden in one string is hidden in every other string of the same value. JSON lines inside a string are read as JSON. |
| `redactBlocks` | `(content: readonly Block[]) => { content: Block[]; hits: Hits }` | Redacts the text of conversation content blocks (`{ type: string, ... }`): `text` blocks and the `content` of each `tool_result`. Every other block is passed as it is. A value hidden in one block is hidden in every other block of the row. |
| `withhold` | `(content: readonly Block[], note: string) => Block[]` | The same blocks with the text of each `text` block and the content of each `tool_result` replaced by `note`. For output that could not be scanned. |
| `countOf` | `(hits: Hits) => number` | The sum of the counts. |
| `addHits` | `(into: Hits, from: Hits) => Hits` | Adds `from` into `into` and returns `into`. |
| `label` | `(kind: string, n = 1) => string` | A kind name for people, with its count: `1 AWS access key`, `2 GitHub tokens`. An unknown kind is used as its own name. |
| `isSecretFile` | `(path: string) => boolean` | True when the last part of `path` names a file that usually holds secrets: `.env` and `.env.*` (not `.env.example`, `.env.sample`, `.env.template` and similar), `.envrc`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.asc`, `*.gpg`, `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, `.netrc`, `.npmrc`, `.pypirc`, `.git-credentials`, `credentials`, `service-account*.json`, `secrets.yaml`, `.htpasswd`, and files in `.ssh`, `.aws`, `.docker` and `.kube` that hold credentials. A path test only; it reads nothing. |
| `mark` | `(kind: string) => string` | The text `[JANITOR-REDACTED:<kind>]`. |
| `Hits` | `type Hits = Record<string, number>` | The count map every function returns. |

Behaviour a consumer can rely on:

- An assignment is read when the name says secret (`password`, `token`, `api_key`, names ending in `password`, `passwd` or `passphrase`, `SSHPASS`, `REDISCLI_AUTH`, and a bare `session` only with a long key-shaped value) and the value looks like a secret. Placeholders (`changeme`, `<your-token>`), file paths, calls (`token=fetchToken(x)`), bare identifiers without a digit, and values that already hold a marker are left.
- A pair is also read in the middle of a line (`cd app; DB_PASSWORD=<v> npm start`, `--password=<v>`, `--password <v>`), with the exceptions listed under `inline-code-shape` in `KNOWN-MISSES.md`.
- A cookie value is hidden in a `Cookie:` or `Set-Cookie:` header, under a `Cookie` key, and in the `-b` / `--cookie` argument of `curl`, when the cookie name is secret or is `session`, `sessionid`, `sessid`, `phpsessid` or `jsessionid`. The cookie pass leaves pagination tokens, placeholders and values under 3 characters, but an older assignment rule still hides a value that looks like a secret (one with a digit, for example) under names such as `page_token`, `next_token`, `prev_token`, `nextPageToken` and `continuation_token`. The cookie forms left visible are listed in `KNOWN-MISSES.md`.
- In the middle of a line any backticked value holding `${` is left (`inline-code-shape` in `KNOWN-MISSES.md`).
- A plain marker word under a secret key (`secret: 'SOME-MARKER-WORD'`) is hidden: its shape is the shape of a password. This is a known false positive, pinned by a test.

## core/ansi.ts: terminal output

| Export | Signature | What it does |
|---|---|---|
| `redactAnsi` | `(text: string) => { text: string; hits: Hits }` | For terminal output with ANSI escape codes that will be printed again. Finds what `redact` finds, also when colour codes cut the secret, and replaces only the displayed characters of each secret with `*` (a wide character with `**`, a combining mark is dropped). Every escape sequence comes back byte for byte, so links, styles and cursor moves are kept. |
| `hiddenRanges` | `(before: string, after: string) => Array<[number, number]> \| undefined` | The ranges of `before` that `after` replaced with markers. A helper of `redactAnsi`; `undefined` when the two cannot be aligned. |

Limits, all pinned by tests and listed in `KNOWN-MISSES.md`: give it the whole output, because a secret cut between two calls is not found; a secret inside a link address, a window title or a clipboard sequence is not hidden, because the text must be printed again unchanged; a secret drawn in two pieces by a cursor move is not found; a value of at most three different line-drawing letters inside a finished drawing is read as a line. It reads the text two ways, four when it holds line-drawing output, so on such input it costs several times `redact` (measured 1 to 3 times on coloured text, 4 to 12 times on rows of line drawing).

## core/pipeline.ts: all passes in order

| Export | Signature | What it does |
|---|---|---|
| `redactAll` | `(text: string, homes: readonly string[], passes: ReadonlySet<Pass> = ALL_PASSES, options: PassOptions = {}) => { text: string; hits: Hits }` | Runs the passes in the fixed order `secrets`, `cards`, `email`, `home` and merges the hits. `homes` are the home-directory literals the caller knows. |
| `PASS_ORDER` | `readonly ['secrets', 'cards', 'email', 'home']` | The fixed order. |
| `ALL_PASSES` | `ReadonlySet<Pass>` | All four passes. |
| `isPass` | `(value: unknown) => value is Pass` | A type guard for a pass name. |
| `Pass`, `PassOptions` | `type Pass = 'secrets' \| 'cards' \| 'email' \| 'home'`; `type PassOptions = { email?: EmailOptions }` | |

## core/cards.ts: payment cards

| Export | Signature | What it does |
|---|---|---|
| `redactCards` | `(text: string) => { text: string; hits: Hits }` | Hides card numbers. A candidate must pass an issuer-prefix check and the Luhn check. A bare run of 17 to 19 digits needs a card word (card, credit, debit, visa, mastercard, amex) within 32 characters before it; grouped numbers use one separator and the printed groupings 4-4-4-4, 4-6-5, 4-6-4 and 4-4-4-4-3. |
| `findCards` | `(text: string) => CardSpan[]` | The spans `redactCards` would hide. Used for parity measurement. |
| `CardSpan` | `{ start: number; end: number }` | |

## core/email.ts: email addresses

| Export | Signature | What it does |
|---|---|---|
| `redactEmails` | `(text: string, options?: EmailOptions) => { text: string; hits: Hits }` | Hides email addresses, span for span as the report sanitizer did. Addresses at the GitHub no-reply domain, example.com and example.org, and `noreply` at the Anthropic domain stay visible. By default a git clone address over SSH also stays visible; pass `{ cloneAddresses: 'hidden' }` to hide it. |
| `findEmails` | `(text: string, options?: EmailOptions) => EmailSpan[]` | The spans `redactEmails` would hide. |
| `EmailOptions`, `EmailSpan`, `DEFAULT_EMAIL_OPTIONS` | `{ cloneAddresses: 'visible' \| 'hidden' }`, `{ start; end }`, `{ cloneAddresses: 'visible' }` | |

## core/home.ts: home paths

| Export | Signature | What it does |
|---|---|---|
| `redactHome` | `(text: string, homes: readonly string[]) => { text: string; hits: HomeHits }` | Rewrites each home literal the caller passes to `~` (or `%USERPROFILE%` for a drive path), Windows `C:\Users\name`, Git Bash and WSL homes, Unix `/Users/name` and `/home/name`, and Claude project slugs (`-Users-name` to `-Users-USER`). A home path is not a secret, so `redact` never does this. Idempotent in text and count. |
| `HomeHits` | `Record<string, number>` | |

## core/known.ts: known values

For a set of values you already hold (a vault), hides every copy of each, whether or not a rule would find it. One Aho-Corasick pass, linear in the text.

| Export | Signature | What it does |
|---|---|---|
| `buildKnownIndex` | `(secrets: readonly KnownSecret[]) => { index: KnownIndex; skipped: number }` | Builds the matcher. A value shorter than `MIN_KNOWN_LENGTH` (8) is skipped and counted in `skipped`. Throws `KnownIndexError` (fixed text, never the value) on a row whose uuid or kind could not be written in a marker. When two rows hold the same value, the first names the marker. |
| `redactKnown` | `(text: string, index: KnownIndex) => { text: string; hits: Hits }` | Replaces each copy with the vault marker of its row. Markers already in the text are copied and never searched. |
| `redactKnownDeep` | `(value: unknown, index: KnownIndex) => { value: unknown; hits: Hits }` | The same over an object or array. |
| `KnownSecret`, `KnownIndex`, `KnownIndexError`, `MIN_KNOWN_LENGTH` | `{ readonly uuid; readonly kind; readonly value }`, opaque, `Error` subclass, `8` | |

The index holds plaintext values in memory. Whoever builds it keeps them out of every output.

## core/marker.ts and core/rows.ts

| Export | What it is |
|---|---|
| `UUID_V4`, `SHIELD_MARKER`, `shieldMarker(kind, uuid)` | The vault marker: the regex source of a v4 uuid, the regex source that reads a marker, and the function that writes one. |
| `isScanned(door, scanPrompts)`, `shieldRow(row, scanPrompts)`, `withheldRow(row, scanPrompts)`, `WITHHELD` | Which conversation rows are scanned (tool results, attachments, hook context, delivered messages, and prompts when `scanPrompts` is true), the row's redacted content, and the content kept for a row that could not be scanned. These serve the janitor's Claude Code mod. |

## core/redact_bridge.ts: line-JSON bridge

Not a module: a script that reads one JSON request per stdin line and writes one JSON response per stdout line, in the same order. It lets a caller without TypeScript (the janitor's Python lanes) use the one rule set. The release carries a build for plain node, `redact_bridge.mjs`, with a `.sha256` file; the protocol is the same and a test compares the two byte for byte.

| Request | Calls |
|---|---|
| `{"t": text}` | `redact` |
| `{"op": "home", "t": text, "homes": [...]}` | `redactHome` |
| `{"op": "both", "t": text, "homes": [...]}` | `redactText`, then `redactHome` |
| `{"op": "jsonl", "t": text, "homes": [...], "passes": [...]}` | `redactJsonLine` always, then on each decoded string `redactHome` when `passes` is absent; with `passes` (a non-empty array as for `all`) `redactAll` runs only the named passes among `cards`, `email`, `home`, so `home` is applied only when named and `secrets` in it adds nothing |
| `{"op": "all", "t": text, "homes": [...], "passes": [...]}` | `redactAll`; `passes` is optional, a non-empty array of `secrets`, `cards`, `email`, `home` |
| `{"op": "ansi", "t": text}` | `redactAnsi` |

Response: `{"t": <text>, "h": {<kind>: <count>}}`. Any failure is one line `{"error": "<fixed text>"}` and exit code 2, and nothing else is written. A caller must fail closed on an error line: a skipped redaction sends secrets out.

`homes`, an array of strings, is required for `home`, `both`, `jsonl` and `all`; a request with no `op`, and `ansi`, do not need it. Only `all` and `jsonl` read `passes`; the other operations ignore it. Any other `op`, `null` included, is an error. With `jsonl`, a text that is not JSON gets the passes after `redactJsonLine` on the whole string (`redactHome` runs only when `passes` is absent or names `home`). For `both`, `jsonl` and `all` the counts of the passes are merged. With `passes` on a JSON line, `cards` and `email` read string values only: a card number written as a JSON number stays visible.

Do not give `all`, `redactAll`, `redact`, `redactAnsi`, op `ansi` or a request with no `op` serialized JSON: they read the text as given, so a line break inside a JSON string is the two characters backslash and n. A provider token or an AWS secret assignment right after a written backslash-n, r or t, or a percent escape, is hidden. Other secrets there can stay visible, for example a bearer value with no digit. Use `jsonl` or `redactJsonLine` for one JSON line. A line with text before the JSON (a grep or numbered Read line) can still miss.

## scan/: the file scanner

`scan/scan.ts` is a command-line tool: it scans a folder and can redact it in place, with a vault and a restore step. It has no documented library API; the other `scan/` files are its internals and may change in any release. The three commands below run with `bun` from a copy of the sources.

### scan/scan.ts

`bun scan/scan.ts [options] [root]`. The root defaults to the current folder. It needs `git` on the PATH.

| Option | Meaning |
|---|---|
| `--all` | Also scan gitignored and hidden files, and each repository `.git/config` |
| `--passes LIST` | Comma list of `secrets`, `cards`, `email`, `home`. Default `secrets,cards` |
| `--jobs N` | Workers. Default: CPU count minus one, between 1 and 8 |
| `--out PATH` | Findings file. Default `~/.secrets_shield/scans/<root name>-<time>.jsonl`. A path inside a git work tree is refused |
| `--max-file-mb N` | Larger files are skipped, except as `--max-large-mb` says. Default 64 |
| `--redact` | Rewrite the files: each secret is replaced by a marker and its value is stored in the vault |
| `--max-large-mb N` | With `--redact`, a text file over `--max-file-mb` and up to N MB is redacted on its own. Default 1024; with `--redact` it must be at least `--max-file-mb` |
| `--min-age-minutes N` | With `--redact`, a file modified within the last N minutes is not written. Default 10 |
| `--file-timeout-base S` | Time limit per file, fixed part, in seconds. Default 30 |
| `--file-timeout-per-mb S` | Time limit per file, added per MB. Default 5 |

`stdout` holds the summary line and the path of the findings file. Records hold paths, kinds and line numbers, never a value. Exit codes: 0 complete with nothing found (with `--redact`: every finding redacted); 1 complete with findings (with `--redact`: something was left unredacted); 3 incomplete; 2 usage or fatal error.

`--redact` changes files only. Secrets already committed stay in git history. Home paths rewritten to `~` are not stored and cannot be restored.

### The vault

Every redacted value is kept in plain text in `~/.secrets_shield/vault.db`, a SQLite file that is not encrypted: anyone who can read the files of that account can read every value.

- `bun scan/vault.ts list` prints one TAB-separated row per value, without the value: uuid, type, origin, first seen, last seen, count.
- `bun scan/vault.ts delete <uuid>` removes one row. Exit 0 deleted, 1 not found, 2 error.

### scan/restore.ts

`bun scan/restore.ts [--any-origin] [--max-large-mb N] <file|root>` puts the vaulted values back in place of their markers. It is for a person at a terminal: agents never run it, and it refuses when stdin is not a terminal. That check stops accidental and unattended runs only; it is not a security boundary.

- `--any-origin`: also restore a marker found outside the file it was made in, as after a project was moved or copied. By default such a marker is left.
- `--max-large-mb N`: a text file over N MB is not read. Default 1024.

Exit codes: 3 incomplete; otherwise 1 when a marker was left or a file with markers was skipped; otherwise 0; 2 usage, guard, missing or broken vault, or fatal error.

### Environment

`SHIELD_SCAN_VERSION` overrides the version written in the summary. Without it the version comes from `.claude-plugin/plugin.json` when that file exists, else from `scan/version.ts`. A set value must be non-empty, at most 64 characters, without whitespace or control characters.

## Versioning

The version in `package.json` follows semver for the exports listed in this file: a removal, rename or signature change needs a major version; a new export a minor one. A change to what an existing call hides or leaves visible is a minor version at least and is named in the release notes with the lines it changes, because a consumer test that pins exact output breaks on it. The `pattern.source` of a rule is not a contract.
