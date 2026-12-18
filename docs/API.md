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
- A backtick string that opens a line's value and is made only of `${...}` runtime parts and separators (a lock id built from a pid, a time and a random number) is left, when every part is a lower-case word of at most 4 letters, or a chain of identifiers joined by dots, each with an optional call that takes nothing or a number. The names in such a chain are not inspected, so a pasted value shaped like one stays visible. Any other part, a literal beside a part, or a quote inside a part keeps it hidden. In the middle of a line any backticked value holding `${` is left, also with text beside it (`inline-code-shape` in `KNOWN-MISSES.md`).
- In a dict or object literal, the quoted key `credentials.json` followed by a bare `CONSTANT_NAME` and a comma is a reference to another constant and is left. Under any other key, or with no comma, or with a digit or lower-case letter in it, the value is hidden.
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
| `{"op": "jsonl", "t": text, "homes": [...]}` | `redactJsonLine`, then `redactHome` on each decoded string |
| `{"op": "all", "t": text, "homes": [...], "passes": [...]}` | `redactAll`; `passes` is optional, a non-empty array of `secrets`, `cards`, `email`, `home` |
| `{"op": "ansi", "t": text}` | `redactAnsi` |

Response: `{"t": <text>, "h": {<kind>: <count>}}`. Any failure is one line `{"error": "<fixed text>"}` and exit code 2, and nothing else is written. A caller must fail closed on an error line: a skipped redaction sends secrets out.

## scan/: the file scanner

`scan/scan.ts` is a command-line tool: it scans a tree and can redact it in place, with a vault and a restore step. It has no documented library API; the other `scan/` files are its internals and may change in any release.

## Versioning

The version in `package.json` follows semver for the exports listed in this file: a removal, rename or signature change needs a major version; a new export a minor one. A change to what an existing call hides or leaves visible is a minor version at least and is named in the release notes with the lines it changes, because a consumer test that pins exact output breaks on it. The `pattern.source` of a rule is not a contract.
