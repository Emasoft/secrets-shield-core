# secrets-shield-core: API reference

This is the reference for the exports a consumer may import. Signatures are copied from the source at the version in `package.json`: this is the 0.5.0 line (`package.json` 0.5.0, `VERSION` in `scan/version.ts` 0.5.0). The compatibility rule that governs them is in the README, section "Compatibility". `import ... from "secrets-shield-core"` gives the names that the README lists; each module can also be imported by its path, such as `secrets-shield-core/core/patterns.ts`.

Conventions that hold for every function below:

- **Pure.** No function reads the environment, the file system or the clock, and none prints. The exceptions are `core/redact_bridge.ts`, a script that reads stdin and writes stdout, and the `scan/` files: a command-line tool, and `scan/release.ts`, whose functions read and write files and the vault.
- **`hits`** is a `Record<string, number>`: the kind of each thing hidden and how many were hidden. `countOf(hits)` is the total. An empty `hits` means the text came back unchanged.
- **Markers.** The secret rules in `core/patterns.ts` write `[JANITOR-REDACTED:<kind>]` (`mark(kind)`). The vault of `scan/` writes `[REDACTED-BY-SECRET-SHIELD. Type: <kind>. ID: <uuid>]` (`shieldMarker`). Both are plain text; neither contains the secret.
- **Idempotent.** Running a function on its own output hides nothing more and counts nothing, except where an entry below says otherwise.
- **Linear time.** Every pass is written to run in time linear in the text. Some consumers run a code scanner with a `REGEX_DOS` rule on their copy of this core, so the rules are written to avoid a repeated group that holds a quantifier (an optional group is not a repeated one).
- **What is not hidden** is listed in `KNOWN-MISSES.md`, each entry pinned by a test. A value the shield leaves visible is a documented limit, not an undefined behaviour.

## core/patterns.ts: secrets

| Export | Signature | What it does |
|---|---|---|
| `redact` | `(text: string) => { text: string; hits: Hits }` | Hides every secret the rules find in `text`: tokens by vendor shape, `name=value` and `name: value` assignments (at the start of a line and in the middle of one), connection-string keys, URL passwords, private keys, bearer values, also when a colour, erase or link code cuts the secret or comes right before it. `redactText`, `redactJsonLine`, `redactDeep` and `redactBlocks` apply the same rules. |
| `redactText` | `(text: string) => { text: string; hits: Hits }` | `redact`, then the strings of each line that is a JSON object or array, read as JSON. Use it for text that may hold JSON lines. The strings of a pretty-printed document, or of JSON with other text on its line, are not decoded: an assignment behind a written line end, or with its value in escaped double quotes, stays visible there (`json-string-not-decoded` in `KNOWN-MISSES.md`). Give a whole pretty-printed document to `redactJsonLine`. |
| `redactJsonLine` | `(line: string) => { text: string; hits: Hits }` | For one JSONL line: finds a secret behind a JSON escape too, and returns a line that still parses when the input parsed. A line that is not JSON goes through `redact`. |
| `redactDeep` | `(value: unknown) => { value: unknown; hits: Hits }` | Redacts the strings inside a plain JSON value (a tool result), keeping its shape. Objects and arrays nested deeper than 12 levels are returned unchanged. The value itself comes back when nothing was hidden. A hidden value that is long and secret-shaped is also hidden where it is copied in other strings the walk reaches; a value under 10 characters, a placeholder, a slug and the other shapes under `prop-refused-shapes` in `KNOWN-MISSES.md` are not spread. JSON lines inside a string are read as JSON. From v0.6.0 a string that is the value of a member is judged with the name of the member too, as `redactJsonLine` judges it in the serialized object: `{ password: "<v>" }` is hidden, and so is any other value of three characters or more without a blank under such a name, a plain word such as `inherit` under `secrets` included. Not judged: the value under the name of a source or data file (`token.ts`), and a value with letters outside ASCII and no digit, which is a sentence in most data. A secret in a name is neither hidden nor counted. A copy of the value of such a member is hidden in the other strings, also when it holds a shorter value that was found elsewhere. The items of an array are not judged by the name of the array, except under a cookie key: `{ passwords: ["<v>"] }` comes back as it is when the value has no form of its own, as it does from `redactJsonLine`. Up to v0.5.0 only the cookie keys count. |
| `redactBlocks` | `(content: readonly Block[]) => { content: Block[]; hits: Hits }` | Redacts the text of conversation content blocks (`{ type: string, ... }`): `text` blocks and the `content` of each `tool_result`. Every other block is passed as it is. A hidden value is also hidden where it is copied in other blocks of the row, with the same limit on which values spread as `redactDeep`. |
| `withhold` | `(content: readonly Block[], note: string) => Block[]` | The same blocks with the text of each `text` block and the content of each `tool_result` replaced by `note`. For output that could not be scanned. |
| `countOf` | `(hits: Hits) => number` | The sum of the counts. |
| `openKeyChars` | `(value: unknown) => number` | How many characters the private-key rule hides behind a BEGIN line with no END line, over all strings of `value` as it was before redaction, so a caller can say how much is gone. From v0.5.0. |
| `addHits` | `(into: Hits, from: Hits) => Hits` | Adds `from` into `into` and returns `into`. |
| `label` | `(kind: string, n = 1) => string` | A kind name for people, with its count: `1 AWS access key`, `2 GitHub tokens`. An unknown kind is used as its own name. |
| `isSecretFile` | `(path: string) => boolean` | True when `path` names a file that usually holds secrets, judged by the file name and, for some, its parent folder. Names: `.env` and `.env.*` (not `.env.example`, `.env.sample`, `.env.template`, `.env.dist`, `.env.defaults`, `.env.schema`), `.envrc`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.asc`, `*.gpg`, `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, `.netrc`, `netrc`, `_netrc`, `.npmrc`, `.pypirc`, `.git-credentials`, `credentials`, `credentials.json`, `service-account*.json` (also `service_account` and `serviceaccount`), `secret` or `secrets` with `.yml`, `.yaml`, `.json`, `.toml` or `.env`, and `.htpasswd`. By parent folder: any file in `.ssh` except `known_hosts`, `config` and `authorized_keys`; `.aws/credentials`, `.aws/config`, `.docker/config.json` and `.kube/config`. A name ending in `.pub` is never one. It reads nothing. |
| `mark` | `(kind: string) => string` | The text `[JANITOR-REDACTED:<kind>]`. |
| `Hits` | `type Hits = Record<string, number>` | The count map every function returns. |

Behaviour a consumer can rely on:

- An assignment is read when the name says secret (`password`, `token`, `api_key`, names ending in `password`, `passwd` or `passphrase`, `SSHPASS`, `REDISCLI_AUTH`, and a bare `session`, `sessionid` or `sessid` only with a value of 40 or more base64 characters that mixes upper case, lower case and digits) and the value looks like a secret. At the start of a line, these values are left: placeholders (`changeme`, `<your-token>`), values that are only `[JANITOR-REDACTED:...]` markers, values starting with `=`, and numbers of up to 7 digits. A quoted value is otherwise hidden when it has 3 or more characters and no space. An unquoted value is hidden only when it has no space and none of `( ) [ ] { } ; ,`, is not identifiers joined by dots (`self.token`), and has 16 or more characters, or 6 or more with a digit. So a long identifier or a path with a digit can be hidden. A storage or account key name that holds no other secret word hides only a value of 40 or more base64 characters that mixes upper case, lower case and digits.
- A pair is also read in the middle of a line (`cd app; DB_PASSWORD=<v> npm start`, `--password=<v>`, `--password <v>`), with the exceptions listed under `inline-code-shape` in `KNOWN-MISSES.md`.
- A cookie value is hidden in a `Cookie:` or `Set-Cookie:` header, under a `Cookie` key, and in the `-b` / `--cookie` argument of `curl`, when the cookie name is secret or is `session`, `sessionid`, `sessid`, `phpsessid` or `jsessionid`. The cookie pass leaves pagination tokens, placeholders and values under 3 characters, but an older assignment rule still hides a value that looks like a secret (one with a digit, for example) under names such as `page_token`, `next_token`, `prev_token`, `nextPageToken` and `continuation_token`. The cookie forms left visible are listed in `KNOWN-MISSES.md`.
- From v0.5.0 a password is also hidden where only its place tells what it is (secrets-shield-core#7). From 3 characters on: after `sshpass -p`, `docker login -p` or `--password`, `curl -u`, `-U`, `--user` or `--proxy-user` (only the part after the colon), `openssl` with a cipher command and `-k` or `-K`, `openssl -pass`, `-passin` or `-passout` with `pass:`, and `-p<v>` or `--password=<v>` of the `mysql` and `mariadb` tools (`-p <name>` names a database and is left), also inside quotes, inside a string of JSON or source code, quoted on its own or in pieces, with escaped signs or blanks, after a path and over lines joined by a backslash; and the `password` of a netrc entry that has a `login` before it, plain or quoted. A quote that opens the password and never closes hides the rest of its line. When the name is a secret name and the value looks like a secret: `config set <name> <v>` and `configure set <name> <v>` (aws, npm, yarn), and a URL query parameter, plain up to the next `&` or `#`, or quoted. Left visible: a value that starts with `$`, `{`, `%` or `<` (after `-p` and `-u` in single quotes and with the sign escaped too), a placeholder, a mask, a plain long option such as `--password-stdin`, a port after `ssh -p`, and an unquoted sentence word such as `with`, `the` or `argument` after `docker login -p` or `--password`. A command split into a list of separate strings is not read. The bounds are in `tool-argument-list` in `KNOWN-MISSES.md`.
- From v0.5.0 a value passed next to a secret name in a call is hidden: `vi.stubEnv("API_KEY", "<v>")`, `os.environ.setdefault('DB_PASSWORD', '<v>')`, also over several lines. The name must be the first argument and quoted, the value the second one and quoted, and it must look like a secret. A tuple or list with no callee before the parenthesis is left. It counts as `assignment`. A value that is, whole, a beginning the token rules know with nothing behind it (`gldt-`, `AKIA`) or an alternation of such beginnings (`(?:glrtr-|glrt-)`, at most 400 characters) stays, because source code passes it next to the name of a token. Any other value, also one with more behind the beginning or in another case, is judged as before. Any called function counts, so a short text given to a helper that joins strings (`j('secret', '<v>')`) is hidden as well: the first text of such a helper cannot be told from a name, and a list of setters would show the values given to every function that is not on it.
- From v0.5.0 a provider key that touches a run of 3 or more `x` or `X`, before or after it, is hidden without a name too. A key glued to any other letter, digit or underscore is not (`glued-key` in `KNOWN-MISSES.md`).
- From v0.5.0 the opening quote of a value that never closes stays in the text: `password="<v>` becomes `password="[JANITOR-REDACTED:assignment]`. Before, the quote was hidden with the value. Other copies of the value in the same text, with or without a quote, are hidden too.
- From v0.5.0, inside JSON on a line, a value read from a mid-line assignment or a tool command never goes past the end of the JSON string it starts in, for `redact`, `redactText`, `redactDeep` and `redactJsonLine`. This holds for a whole object or array, for a member or element of a pretty-printed document, and for each object or array with other text around it, brackets and quotes included (`[INFO] {...} [200]`, `msg="x" {...}`). After 8 brackets on a line that open no document, and in JSON cut in the middle, the text is read as plain text: a string there that ends in `NAME=` can still take the brackets behind it for a value, as in v0.4.0, and `redact` and `redactText` can then break that JSON. Before, a string or a key that ends in `NAME=` could make `redactJsonLine` throw "redaction broke the JSON of a line", and made `redactText` and `redactDeep` skip the decoded strings of that line. One kind of line that still causes it is known: a string that ends in an empty cookie value with something other than a string behind it (`["Cookie: session=",7]`); `redact` and `redactText` break such a line. A caller has to treat the error as a refusal. A key that stops in an assignment (`password=`, `token:`, `export TOKEN="`) gives its value, when that is a string, the context of that name; a key that goes on behind the sign (`token: last used`, `token: "last used"`, `Jwt:ClientSecret`) does not. In a list, a number of four characters or more between two strings, the first of which ends in the name of a secret and a sign (`["password=",12345678,"x"]`), becomes a marker in quotes, and the line stays JSON. Behind a tool password that ends that way (`["sshpass -p DB_PASSWORD=",12345678,"x"]`) the number stays visible. A number that is the value of a member (`{"password=":12345678}`) stays visible.
- In the middle of a line any backticked value holding `${` is left (`inline-code-shape` in `KNOWN-MISSES.md`).
- A secret cut by a terminal code that `TERMINAL_CODE` in `core/escape.ts` matches, or right after one, is hidden, wherever the code cuts it: the text is read as it is and with those codes removed, and what any reading finds is hidden, with the same hit count as without the code. A word that follows a token with nothing but such a code between them is hidden with it, as in the same text without the code: nothing tells it from the rest of a token that the code cuts. (Before v0.5.0 the second reading saw only what the first had left. Of a token cut late, for example by `grep --color` around a match, the first piece was hidden on its own and the rest stayed visible.) `TERMINAL_CODE` matches colour codes (ESC [, digits, semicolons or colons, then m), erase-line codes (ESC [, digits only, then K), any OSC code (links, window titles, clipboard) on one line ended by BEL, ESC backslash or the byte 0x9c, the charset switch ESC ( B, and all of these written as text (`\u001b`, `\U001B`, `\x1b`, `\033`, `\e`; the u and the hex letter b in either case; from v0.5.0 with up to 16 backslashes, as in JSON inside JSON). ESC ( B and written colour and erase codes are matched in releases from v0.4.0, written links and a written ESC ( B from v0.5.0. It does not match cursor moves, erase-display (ESC [ n J), the one-byte CSI, or other charset designators, so such a code still cuts a secret, and an assignment or a URL right after one can stay visible (`terminal-code-gaps` in `KNOWN-MISSES.md`). A whole provider token or a Bearer value right after a terminal code is hidden, and so is one right after an escape written as text: `\n`, `\r`, `\t` and `%22` in earlier releases too, the other escapes of C and JSON (`\f`, `\x22`, `\u0022`) from v0.5.0; `other-written-escapes` names the forms that are left. A code inside a hidden stretch is moved to just after the marker, or dropped when the reading with the codes hides it as part of the value (a URL password). Two limits. The first: when an unquoted assignment or option value ends at a link code, only the ESC byte is dropped, and the rest of the code stays as text (`]8;;http://h` and BEL), but on a line of JSON given to `redactText`, `redactJsonLine` or `redact` the code mostly stays whole (not when the assignment stands right after a written line end). The second: when a link code stands inside a URL and an `@` follows later, the URL password rule hides from the address of the code on, its end included, so an open link code is left. Behind a tool password without quotes (`sshpass -p<v>`, `curl -u me:<v>`) a link code with a real ESC loses all before its `;;`, a title code goes whole, and a code written as text stays; inside the quotes of such a password a code goes with it. In terminal text `redactAnsi` keeps every code. Text without such a code is read once. `redactJsonLine`, `redactDeep` and `redactText` read each decoded string the same way, where a backslash-u escape is a real ESC.
- From v0.5.0 the password of a URL that stands directly behind a hidden token is hidden: the token takes the letters of the scheme with it, so a marker right before `://user:<v>@host` counts as a scheme.
- A value that is only the bracketed word `[REDACTED]`, in any case, is a placeholder and is left, also as a JSON or escaped-JSON value (secrets-shield-core#12). A value that holds more than that word is hidden.
- An assignment value (a line, a JSON or escaped-JSON pair, a mid-line assignment) or a tool password whose mask runs are more than half of it is left as already redacted (secrets-shield-core#17), when no visible piece between the runs could be a whole secret. Mask runs: one or more ellipsis characters, 3 or more dots, stars or bullets, 4 or more x or X with no letter or digit beside them (`XXXX-XXXX-1234`), or 8 or more x or X. A piece could be a whole secret from 6 characters on, except a fixed placeholder word (`changeme`), and except, under 16 characters and without a digit, a prefix that ends in `-` or `_` (`sk-proj-`) or a piece that holds `test`, `fake`, `example`, `dummy`, `sample`, `redacted`, `placeholder`, `mask` or `hidden`. So `Ab3d****************` is left, and a complete password beside any run is hidden unless it has one of these forms. Provider tokens are not judged by this rule: a token such as `glpat-` followed by 20 x stays hidden. An ellipsis or three dots after a visible prefix, and runs of other characters, stay hidden (`KNOWN-MISSES.md` over-half-masked-value).
- An unquoted assignment value (a line or a mid-line assignment) that is a small numeric constant or a block-glyph bar is left (secrets-shield-core#16): a grouped integer such as `1_000_000` or a one-dot decimal such as `0.000001` with at most 3 significant digits, or a product of two numbers such as `60*1000` with at most 2 significant digits each, all of at most 9 characters; a bar of 2 to 64 block glyphs (U+2580 to U+259F) of at most 2 kinds with one change point; or the ascending eighth-block ramp U+2581 to U+2588 repeated 1 to 4 times. The same value quoted or in a JSON pair, braille, 3 or more operands, and joins by `/` or `%` stay hidden.
- From v0.5.0 the value of a name is left when it is, whole and in one case, a word of a test result or of a type (`FAIL`, `skipped`, `ok`, `error`, `string`, `boolean` and the others of `PLAIN_WORD` in `core/patterns.ts`). This holds for assignments, options, JSON pairs and calls. A tool password and a cookie of three letters or more, a password in a connection string and one between XML tags are hidden also when they are such a word (secrets-shield-core#25).
- From v0.5.0 a value of 16 characters or more under the name of a page token (`NEXT_TOKEN`, `PAGE_TOKEN`, `nextPageToken`, `continuation_token`) is left when it is base64 or base64url of a JSON object, such as an encoded offset, in which no rule finds a secret and no string has a colon in it. Any other value under such a name is hidden as before (secrets-shield-core#24).
- From v0.6.0 a string in quotes behind an operator of an assignment to a secret name is hidden when it looks like a password: a digit, and letters of both cases or 16 characters, and not the name of a variable (`password = env.PW || "<v>"`, `??`, `or`, `else`, both strings of `c ? "<a>" : "<b>"` and of `"<a>" if c else "<b>"`). The expression is read over a line end when it goes on there: behind `=`, behind an operator or an open bracket, or when the next line starts with `?`, `||`, `??`, with `:` of a conditional, or inside an open bracket with `or`, `if` or `else`. An empty line ends it. A string right behind the sign is judged in the same way whatever follows it: in brackets, on the next line, or with text behind it (`password = ("<v>")`, `password = "<v>" + x`, `password := "<v>"`; secrets-shield-core#39). Blanks at the ends of such a string are left, and the value between them is judged (`password=' <v>'`; secrets-shield-core#29). Four or more words of lower-case letters, digits and hyphens, 120 characters at most, are hidden as a passphrase when the name ends in password, passphrase or passwd and none of them is a word of a message or a description such as `too short`, `please enter` or `from the` (secrets-shield-core#29). A description of four such words without one of these is hidden too (`password: "generated during first boot"`). It counts as `assignment` (secrets-shield-core#26).
- From v0.6.0 an assignment right behind `<` or `>` is read, as in a line of HTML (`<b>password=<v></b>`). A value in quotes counts there only when it starts with a letter or a digit and holds no blank, comma or semicolon, because a string of code can end in a label (`"<b>Password:"+e.pw`), and a name with a colon and no blank behind `<` is a tag with a namespace (`<token:RequestV2>`). Before, it was read only at the start of the text, behind a blank, or behind one of `;`, `|`, `(`, `{`, `[`, `,` and a quote.
- From v0.6.0 a JSON document in the text stays one: when a rule takes a sign of the document with a secret (the closing quote of a list item printed on its own line, the brackets behind an empty cookie value), the document is written again with its brackets, commas, colons, blanks and quotes, and with `true`, `false` and `null`. What was hidden inside a string stays hidden, and a number of which a part was hidden becomes a marker in quotes. This holds for `redact`, `redactText`, `redactDeep`, `redactBlocks`, `redactJsonLine` and the passes for secrets and cards of `redactAll`, and for a document that is the whole text, one line (a comma may follow) or a block from a line that starts with `{` or `[` to the next line that starts with `}` or `]` behind the same blanks. A string of a document that is a document itself, whole, is repaired too (3 levels); one that holds other text around a document is not. Not repaired: a document with other text on its line (a number that is hidden there is a marker without quotes), a block that ends with more than one bracket on its last line (`}]`), one of which a secret takes the last line end, one behind eight or more open lines that start with a bracket, each with more blanks than the one before, and one in which hidden names would become the same marker, because a reader would then keep only the last of these members: a private key that is opened in a string and never closed, or two names that are tokens of one kind. A document that is hidden whole, as the value of a secret name, stays one marker. One hidden stretch over several strings gives a marker in each of them and counts once. Up to v0.5.0 such a document no longer parsed.
- From v0.6.0 `redactJsonLine` returns lines that it refused before with the error `redaction broke the JSON of a line`. None of 156,000 random lines gave this error any more; keep the handler all the same.
- From v0.6.0 the signature of a presigned URL is hidden: the query parameters `X-Amz-Signature`, `X-Goog-Signature`, `signature` and `sig` with a value of 20 or more characters that holds a digit, also behind `&amp;` and `\u0026`, and in a URL that is the encoded parameter of another one (`%26sig%3D`). It counts as `assignment` (secrets-shield-core#35).
- Under the quoted key `credentials.json`, an unquoted all-uppercase value of at most 24 characters with an underscore, followed by a comma, is read as the name of another constant and left (`"credentials.json": EMPTY_JSON_OBJECT,`, secrets-shield-core#14). `redact` takes no file name, so the rule reads the line shape only. A quoted value, no comma, another key, lower case, a digit or more than 24 characters is not exempt. The values of secrets-shield-core#3, #11 and #15 stay hidden.
- A quoted value such as `secret: 'PRIVATE-README-SENTINEL'` is hidden although it is a readme marker and no secret: its shape is the shape of a password. This is a known false positive, pinned by a test.

### Credentials that only the format of a file marks

From v0.6.0 a last pass (`core/credential-files.ts`, secrets-shield-core#110) hides these in `redact`, `redactText`, `redactJsonLine`, `redactDeep` and `redactBlocks`. It reads what all other rules left and only puts marks in the place of text. They are counted as `assignment`, a private key as `private-key`:

- **`.pgpass`**: the password of `host:port:database:user:password`, alone on a line (also indented, behind `echo`, or as `cat -n` and a search in a file named `pgpass` print it) or whole in quotes. The port is `*`, 5430 to 5439, one of these with a digit before it, or 6432. With any other port of four or five digits the host needs a dot or is `localhost`, and the password 12 characters with a digit and letters of both cases. A host that ends like a source file and a database named like a log level are left.
- **Docker**: a quoted `"auth"` whose value is base64 of `user:password`, `identitytoken`, `registrytoken`, and the whole `.dockerconfigjson` of a Kubernetes pull secret.
- **npm and yarn**: `_auth` (base64 of `user:password`) and `_password` (base64 of readable text) behind a registry, `npm config set`, `--` or `NPM_CONFIG_`, and `npmAuthIdent`.
- **A private key in base64**, under any name, from 80 characters on, also wrapped over lines of 40 characters or more. A certificate is left.
- **A YAML block scalar** (`password: |` and the value on the next line) under a secret name, when the block has one line. The line is judged like a value without quotes behind the name. A path and `name=value` are left.

Copies of such a password elsewhere in the text are hidden too, copies of a login or key in base64 are not. What stays visible is named in `KNOWN-MISSES.md` under `kubernetes-value-under-a-plain-name` and `credential-file-forms`.

### Runs of more than a million characters under Node

The pattern engine of Node gives up with a `RangeError` on one unbroken run of about 6 million letters, digits and `+ - . / = _ ~` behind the name of a secret or the first letters of a key (the base64 of a file, for instance). Bun reads such a text. Up to v0.5.0 the error goes to the caller, nothing of the text is hidden, and the caller must withhold the text.

From v0.6.0 `redact`, `redactText`, `redactJsonLine`, `redactDeep`, `redactBlocks`, `redactAnsi`, `redactUnlabeled`, the default `redactAll` and the bridge read such a text a second time, with the middle of each run over 1,000,000 characters left out (`core/long-runs.ts`). A run that is no secret of its own is then replaced whole by `[JANITOR-REDACTED:unread-run]` and counted under `unread-run`, because nobody read its middle; `redactAnsi` covers it with `*`. So under Node a text that is only long can lose its long run. A text that can be read the first time keeps its result.

What can still throw: a second `RangeError`, and `redactAsText`, `redactJsonLineAsText` and `redactAll` with `keepsDocuments: false`, which the file scanner uses under bun. Withhold the text then.

### Hidden on purpose, though it is often no secret

The rules judge the name and the shape of a value. They cannot tell a made-up value from a real one, and a text does not say whether it is source code. So these are hidden, and that is intended. The owner ruled for 0.4.0 that this library hides everything that the copy of the first consumer hides. The owner approved four exceptions since then: small numeric constants and bars (#16), values masked by more than half (#17), paging positions (#24) and a closed list of plain words (#25). The lists of URL beginnings below are left from v0.6.0 on.

- **Placeholders and made-up values of documents and tests** under a secret name or in the shape of a token: `GITHUB_TOKEN=ghp_your_token_here`, `password: 'correct'`, `const SECRET = 'test-secret-1'`, `Bearer` with a test token, a PEM block around test text. In quotes, only whole values of a closed list are left, such as `changeme`, `<your-token>` and `***`. Without quotes, short words are left too: the lengths are in the paragraph on assignments above.
- **Code under a secret name**: the name of a variable, a type or a constant of 16 characters or more, or of 6 or more with a digit in it (`const pwd: string = effectivePassword`, `getToken: SudoTokenResolver`, `"access_token": ACCESS_TOKEN_VALUE`), a file name or a path (`CREDENTIALS_FILENAME = 'credentials.json'`, `PRIVATE_KEY="${DIR}/private.pem"`), a template or a shell default with text in it (`` `job_${process.pid}` ``, `"${API_KEY:-${OTHER:-}}"`).
- **Settings whose name holds a secret word**: `credentials: 'include'`, `passwordSetAt: '<date>'`, `ChangePassword: 'user:configure'`, the name of a hash algorithm.
- **A copy of a hidden value** anywhere else in the same text.

What to do about one: in a file, `scan/release.ts` (from v0.5.0) puts the value back by the id of its marker and remembers it for that file. In a test, build the value from parts at run time, as the tests of this library do. A tool that only blocks, such as a commit hook, can have an allow list of its own.

From v0.6.0 a list of URL beginnings in a shell or regex pattern (`http://*|https://*|git` and an at-sign, or `^(https://|ssh://|git` and an at-sign) is not read as a URL with a password any more (secrets-shield-core#59, #69). It is left only when nothing but `* | ( ) ? ^ . \\` and the names `http`, `https`, `git`, `ssh`, `ftp`, `ftps` and `file` stand where the password would be. The copy of the first consumer still hides them. They were a URL read wrongly, not a value judged too strictly.

## core/ansi.ts: terminal output

| Export | Signature | What it does |
|---|---|---|
| `redactAnsi` | `(text: string) => { text: string; hits: Hits }` | For terminal output with ANSI escape codes that will be printed again. Use it for raw terminal text: `redact` and the functions built on it (`redactText`, `redactDeep`, `redactBlocks`, `redactJsonLine`, `redactAll`, bridge op `jsonl`) also hide a secret cut by or right after a code that `TERMINAL_CODE` matches (listed under core/patterns.ts above; pinned by tests for `redact`, `redactText`, `redactJsonLine` and op `jsonl`), but they write a marker in its place and move the codes that were inside it to just after the marker. In serialized JSON, where the escape is written as text, `redactAnsi` does not help. Finds what `redact` finds, also when colour codes cut the secret, apart from the cases listed for it in `KNOWN-MISSES.md`, and replaces only the displayed characters of each secret with `*`. From v0.6.0 it also finds a secret behind a code that was cut off together with its numbers, such as `ESC [ 0` before the BEGIN line of a private key; the characters that end the cut code for a terminal (here the five dashes and the B) stay. One star stands for one column (a wide character becomes `**`, a combining mark is dropped). Every escape sequence comes back byte for byte, so links, styles and cursor moves are kept. If a secret is found and its place cannot be worked out, every visible character except line breaks, tabs and box-drawing and block-element characters (U+2500 to U+259F) is masked and `hits` holds `ansi-unlocated`; on one fallback path, letters and symbols drawn by the DEC drawing set also stay. |
| `hiddenRanges` | `(before: string, after: string) => Array<[number, number]> \| undefined` | The ranges of `before` that `after` replaced with markers. A helper of `redactAnsi`; `undefined` when the two cannot be aligned. |

Limits, all pinned by tests and listed in `KNOWN-MISSES.md`: give it the whole output, because a secret cut between two calls is not found; a secret inside a link address, a window title or a clipboard sequence is not hidden, because the text must be printed again unchanged; a secret drawn in two pieces by a cursor move is not found; a value of at most three different line-drawing letters inside a finished drawing is read as a line. It reads the text two ways, four when it holds line-drawing output, and once more when an escape may have taken the first letters of a value (that fifth reading in releases from v0.4.0), so it can cost several times `redact` on rows of line drawing (measured 4 to 12 times before the fifth reading was added; one sample of 160 KB on 0.5.0: 2.1 times without a secret in it, and 0.4 times on coloured text with 15 secrets).

## core/pipeline.ts: all passes in order

| Export | Signature | What it does |
|---|---|---|
| `redactAll` | `(text: string, homes: readonly string[], passes: ReadonlySet<Pass> = ALL_PASSES, options: PassOptions = {}) => { text: string; hits: Hits }` | Runs the passes in the fixed order `secrets`, `cards`, `email`, `home` and merges the hits. `homes` are the home-directory literals the caller knows. Throws an `Error` (fixed text, never the value) when `passes` is empty or holds a value that is not a pass; it never skips one. |
| `PASS_ORDER` | `readonly ['secrets', 'cards', 'email', 'home']` | The fixed order. |
| `ALL_PASSES` | `ReadonlySet<Pass>` | All four passes. |
| `isPass` | `(value: unknown) => value is Pass` | A type guard for a pass name. |
| `Pass`, `PassOptions` | `type Pass = 'secrets' \| 'cards' \| 'email' \| 'home'`; `type PassOptions = { email?: EmailOptions; secrets?: { unlabeled?: boolean }; keepsDocuments?: boolean }` | `secrets.unlabeled` (from v0.5.0, off by default) runs `redactUnlabeled` right after `redact`, in the secrets pass. `keepsDocuments: false` (from v0.6.0) leaves out `keepDocuments` in the passes for secrets and cards, for a caller that lines the result up with the text. |

## core/unlabeled.ts and core/git-hash.ts: long tokens with no name (opt-in)

In releases from v0.5.0. Nothing here runs unless a caller asks for it: `redact` and every default stay as they are.

| Export | Signature | What it does |
|---|---|---|
| `redactUnlabeled` | `(text: string) => { text: string; hits: Hits }` | Hides, under the kind `unlabeled-token`, a token of 32 or more hex digits, of 24 or more base64 characters with upper case, lower case and a digit that does not read as a path, or of 32 or more lowercase letters and digits with a digit. It cannot tell such a token from a checksum or a content hash and hides those too. A git object id that its context confirms is left. Markers already in the text are kept whole. Run it after `redact`, so the named rules keep their kinds. |
| `looksUnlabeledSecret` | `(token: string) => boolean` | The test above for one token, without the git context. |
| `UNLABELED_KIND` | `'unlabeled-token'` | The kind it writes and counts. |
| `isGitHash` | `(value: string, before: string) => boolean` | True when `value` is a full git object id (40 or 64 lowercase hex digits) and the end of `before`, the text in front of it, says so: a word such as `commit`, `parent`, `tree`, `Merge` or `ref`, or a git command that takes ids (`git show`, `git log`, `git diff` and the like; not `git config` or `git -c`). The length alone is never enough. The context is ordinary text, so treat the answer as a hint: use it only to free a string that no named rule hides, as `redactUnlabeled` does. |

## core/cards.ts: payment cards

| Export | Signature | What it does |
|---|---|---|
| `redactCards` | `(text: string) => { text: string; hits: Hits }` | Hides card numbers. A candidate must pass an issuer-prefix check and the Luhn check. A bare run of 17 to 19 digits needs a card word (card, credit, debit, visa, mastercard, amex) within 32 characters before it; grouped numbers use one separator and the printed groupings 4-4-4-4, 4-6-5, 4-6-4 and 4-4-4-4-3. |
| `findCards` | `(text: string) => CardSpan[]` | The spans `redactCards` would hide. Used for parity measurement. |
| `CardSpan` | `{ start: number; end: number }` | |

## core/email.ts: email addresses

| Export | Signature | What it does |
|---|---|---|
| `redactEmails` | `(text: string, options: EmailOptions = DEFAULT_EMAIL_OPTIONS) => { text: string; hits: Hits }` | Hides email addresses. Addresses at the GitHub no-reply domain, example.com and example.org, and `noreply` at the Anthropic domain stay visible. By default a git clone address over SSH also stays visible, while an earlier report tool hides it; pass `{ cloneAddresses: 'hidden' }` to hide it. From v0.6.0 an image name such as `icon` + `@2x.png` stays too: the domain is, whole, `1x`, `2x` or `3x` and `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp` or `.svg` (secrets-shield-core#32). |
| `findEmails` | `(text: string, options: EmailOptions = DEFAULT_EMAIL_OPTIONS) => EmailSpan[]` | The spans `redactEmails` would hide. |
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
| `buildKnownIndex` | `(secrets: readonly KnownSecret[], options: KnownOptions = {}) => { index: KnownIndex; skipped: number }` | Builds the matcher. A value shorter than `MIN_KNOWN_LENGTH` (8), or one that `options` leaves out, is skipped and counted in `skipped`. Throws `KnownIndexError` (fixed text, never the value) on a row whose uuid or kind could not be written in a marker, or whose value is not a string. When two rows hold the same value, the first names the marker. |
| `redactKnown` | `(text: string, index: KnownIndex) => { text: string; hits: Hits }` | Replaces each copy with the vault marker of its row. Markers already in the text are copied and never searched. |
| `redactKnownDeep` | `(value: unknown, index: KnownIndex) => { value: unknown; hits: Hits }` | The same over an object or array, except that an object or array nested more than 12 levels deep is returned unchanged. An object key is never changed, also when it equals a known value: the value keeps its shape, so read keys that can hold a secret with `redactKnown` on the text. |
| `KnownSecret`, `KnownIndex`, `KnownIndexError`, `MIN_KNOWN_LENGTH` | `{ readonly uuid; readonly kind; readonly value }`, opaque, `Error` subclass, `8` | |
| `KnownOptions` | `{ isReleased?: (secret: KnownSecret) => boolean; skipLabels?: boolean }` | From v0.5.0. What `buildKnownIndex` leaves out, both off by default; see below. |

The index holds plaintext values in memory. Whoever builds it keeps them out of every output. These functions do not judge the context: every value in the index is hidden wherever it stands. From v0.5.0 `buildKnownIndex` takes `KnownOptions` to leave values out, both off by default. `isReleased(secret)` returns true for a value that an agent released with `scan/release.ts`: a release counts for one file, so compare the file the text comes from and the sha256 of the value with the rows of `listReleases()`. `skipLabels: true` leaves out a value made only of words from a fixed list that name a secret or stand in for one, such as `password`, `client-secret` or `your_api_key`; a password that is made only of those words then stays visible.

## core/marker.ts and core/rows.ts

| Export | What it is |
|---|---|
| `UUID_V4`, `SHIELD_MARKER`, `shieldMarker(kind, uuid)` | The vault marker: the regex source of a v4 uuid, the regex source that reads a marker, and the function that writes one. |
| `isScanned(door, scanPrompts)`, `shieldRow(row, scanPrompts)`, `withheldRow(row, scanPrompts)`, `WITHHELD` | Which conversation rows are scanned (tool results, tool messages, attachments, hook context, delivered messages, and prompts when `scanPrompts` is true), the row's redacted content, and the content kept for a row that could not be scanned. These serve a live filter of a consumer. |

## core/redact_bridge.ts: line-JSON bridge

Not a module: a script that reads one JSON request per stdin line and writes one JSON response per stdout line, in the same order. It lets a caller without TypeScript (for example the Python code of a consumer) use the one rule set. The release carries a build for plain node, `redact_bridge.mjs`, with a `.sha256` file; the protocol is the same and a test compares the two byte for byte.

| Request | Calls |
|---|---|
| `{"t": text}` | `redact` |
| `{"op": "home", "t": text, "homes": [...]}` | `redactHome` |
| `{"op": "both", "t": text, "homes": [...]}` | `redactText`, then `redactHome` |
| `{"op": "jsonl", "t": text, "homes": [...], "passes": [...]}` | `redactJsonLine` always, then on each decoded string `redactHome` when `passes` is absent; with `passes` (a non-empty array as for `all`) `redactAll` runs only the named passes among `cards`, `email`, `home`, so `home` is applied only when named and `secrets` in it adds nothing |
| `{"op": "all", "t": text, "homes": [...], "passes": [...]}` | `redactAll`; `passes` is optional, a non-empty array of `secrets`, `cards`, `email`, `home` |
| `{"op": "ansi", "t": text}` | `redactAnsi` |
| `{"op": "files", "paths": [...]}` | `isSecretFile` for each path (from v0.5.0); the response is `{"files": [true, false, ...]}`, one answer per path in the same order. The name alone decides, and no file is opened. `paths` must be an array of strings |

From v0.5.0 a request with no `op`, and `both`, `jsonl` and `all`, also take `"unlabeled": true`, which runs `redactUnlabeled` after every other pass (on each decoded string of a JSON line). Absent or `false` changes nothing. A value that is not a boolean is an error, and so is `true` with `home` or `ansi`, so a caller never believes the pass ran when it did not.

To judge a command text, send it with `both` and `"homes": []`: an empty `h` means that no rule found a secret in it. The bridge does not split a command into words or look for file names in it; a caller that knows the files of a command asks for them with `files` (secrets-shield-core#23).

Response (every operation but `files`): `{"t": <text>, "h": {<kind>: <count>}}`. A request the bridge rejects, or a redaction that throws, gives one line `{"error": "<fixed text>"}` and exit code 2. A failure while reading stdin or writing the response writes no error line. When the response cannot be written, because the reader went away, the exit code is 3 (from v0.6.0; before, it was 0 under bun). Under bun this holds only for a reader that was gone before the write: bun reports one that leaves in the middle of it as success. A caller must fail closed on an error line, on any non-zero exit and on a request that got no response line: a skipped redaction sends secrets out.

`homes`, an array of strings, is required for `home`, `both`, `jsonl` and `all`; a request with no `op`, and `ansi`, do not need it. Only `all` and `jsonl` read `passes`; the other operations ignore it. Any other `op`, `null` included, is an error. With `jsonl`, a text that is not JSON gets the passes after `redactJsonLine` on the whole string (`redactHome` runs only when `passes` is absent or names `home`). For `both`, `jsonl` and `all` the counts of the passes are merged. With `passes` on a JSON line, `email` reads the strings; `cards` reads the numbers too, and a card number written as a JSON number comes back as a string that holds the marker (from v0.6.0; before, it stayed visible).

Do not give `all`, `redactAll`, `redact`, `redactAnsi`, op `ansi` or a request with no `op` serialized JSON: they read the text as given, so a line break inside a JSON string is the two characters backslash and n. A provider token or an AWS secret assignment right after a written backslash-n, r or t, or a percent escape, is hidden. Other secrets there can stay visible, for example a bearer value with no digit. Use `jsonl` or `redactJsonLine` for one JSON line, one line for each call. JSON that is not one whole line (text before or after it, a pretty-printed document in `redactText`) can still miss: see `json-string-not-decoded` in `KNOWN-MISSES.md`.

## scan/: the file scanner

`scan/scan.ts` is a command-line tool: it scans a folder and can redact it in place, with a vault and a restore step. `scan/release.ts` has the only library API here; the other `scan/` files are internals and may change in any release. The commands below run with `bun` from a copy of the sources.

### scan/scan.ts

`bun scan/scan.ts [options] [root]`. The root defaults to the current folder. An empty root or an empty `--out` is a usage error, and so is an empty path for `restore.ts` and `release.ts`. It needs `git` on the PATH.

| Option | Meaning |
|---|---|
| `--all` | Also scan gitignored files, hidden ones included, and each repository `.git/config`. Hidden files that git does not ignore are scanned without it |
| `--passes LIST` | Comma list of `secrets`, `cards`, `email`, `home`. Default `secrets,cards` |
| `--jobs N` | Workers. Default: CPU count minus one, between 1 and 8 |
| `--out PATH` | Findings file. Default `~/.secrets_shield/scans/<root name>-<time>.jsonl`. A path inside a git work tree is refused |
| `--max-file-mb N` | Larger files are skipped, except as `--max-large-mb` says. Default 64 |
| `--redact` | Rewrite the files: in a file that is written, each secret found is replaced by a marker and its value is stored in the vault, except what is still found after the last round, which is left in place and reported as residual. A file that is skipped is left as it is |
| `--max-large-mb N` | With `--redact`, a text file over `--max-file-mb` and up to N MB is redacted on its own. Default 1024; with `--redact` it must be at least `--max-file-mb` |
| `--min-age-minutes N` | With `--redact`, a file modified within the last N minutes is not written. Default 10 |
| `--file-timeout-base S` | Time limit per file, fixed part, in seconds. Default 30 |
| `--file-timeout-per-mb S` | Time limit per file, added per MB. Default 5 |

`stdout` holds the summary line and the path of the findings file. Records hold paths, kinds and line numbers, never a value. Exit codes: 0 complete with nothing found (with `--redact`: nothing but home paths left unredacted); 1 complete with findings (with `--redact`: a finding other than a home path was left unredacted, or a residual hit); 3 incomplete; 2 usage or fatal error.

Only `.jsonl` and `.ndjson` files are read as JSON. In every other file, `.json` files and JSON lines in a `.log` file included, the strings are not decoded, so the assignments named in `json-string-not-decoded` in `KNOWN-MISSES.md` are neither reported nor redacted, and the exit code can be 0.

`--redact` changes files only. Secrets already committed stay in git history. Home paths rewritten to `~` are not stored and cannot be restored.

### The vault

By default every redacted value is kept in plain text in `~/.secrets_shield/vault.db`, a SQLite file that is not encrypted: anyone who can read the files of that account can read every value. `~` is the home folder of the account read from the system account database by uid (dscl on macOS, getent on Linux), never `HOME`; on any other platform that lookup throws a `VaultError`, so the default vault cannot be opened there. `SECRETS_SHIELD_VAULT_DIR` is a test-only override, not a way to move the vault: it is honoured only for an absolute path whose real path (symlinks and `..` resolved) lies strictly inside the real path of `os.tmpdir()`, and any other value is fatal. A second table, `released` (from v0.5.0), holds what `release.ts` freed: the file path, a sha256 of the value, the date and the reason, never the value. A vault of an earlier version gets that table when it is opened and keeps its rows.

- `bun scan/vault.ts list` prints one TAB-separated row per value, without the value: uuid, type, origin, first seen, last seen, count.
- `bun scan/vault.ts delete <uuid>` removes one row. Exit 0 deleted, 1 not found, 2 error.

### scan/restore.ts

`bun scan/restore.ts [--any-origin] [--max-large-mb N] <file|root>` puts the vaulted values back in place of their markers. It is for a person at a terminal: agents never run it, and with the default vault it refuses when stdin is not a terminal. That check stops accidental and unattended runs only; it is not a security boundary.

- `--any-origin`: also restore a marker found outside the file it was made in, as after a project was moved or copied. By default such a marker is left.
- `--max-large-mb N`: a text file over N MB is not read. Default 1024.

Exit codes: 3 incomplete; otherwise 1 when a marker was left or a file with markers was skipped; otherwise 0; 2 usage, guard, missing or broken vault, or fatal error.

### scan/release.ts

Undoes a false positive (from v0.5.0). Unlike `restore.ts` it is made for an agent, whatever rule hid the value: the value goes back into the files and nowhere else. No result, output or error holds it. Run by `bun`, as a module or as a command.

| Export | Signature | What it does |
|---|---|---|
| `releaseFalsePositive` | `(options: ReleaseOptions) => Promise<ReleaseResult>` | Given the `id` of a vault marker and absolute `roots` (folders, hidden and gitignored files included, or files), puts the value back in every file under them that holds that marker, records that the value is not a secret in those files, and deletes the vault row. The file the marker was made in is recorded too when it lies under a root; when it does not, nothing is recorded for it, so a mistyped root releases nothing. `dryRun` is true by default: it writes no file and no row, and the counts say what a real run would restore. The row is kept, and `rowKept` says why, when a marker was left, a file that may hold one was skipped, the file it was made in still holds it because it lies outside the roots or is a binary file or a symlink now, or no marker was found. A marker in another binary file is not looked for. `otherIdsWithSameValue` counts the ids of other files that hold the same value: each needs its own release. |
| `listReleases` | `() => Promise<ReleasedRow[]>` | Every release on record: file path, sha256 of the value, date, reason. |
| `forgetRelease` | `(origin: string, sha256: string) => Promise<boolean>` | Takes a release back, so the next `--redact` hides the value in that file again. False when there is no such release. |
| `ReleaseOptions` | `{ id: string; roots: readonly string[]; dryRun?: boolean; reason?: string }` | `dryRun` is true when it is left out. `reason` is kept with the release; the value is cut out of it when it is there. |
| `ReleaseResult` | `{ id: string; dryRun: boolean; filesRestored: number; markersRestored: number; markersLeft: number; skipped: Record<string, number>; releasedPaths: number; deleted: boolean; rowKept: RowKept \| null; otherIdsWithSameValue: number }` | `skipped` counts files by reason. `releasedPaths` is the number of files the value is now released for, 0 in a dry run. |
| `RowKept`, `ReleaseError` | a type and an `Error` subclass | A refused or failed release throws a `ReleaseError` or a vault error, both fixed text. `RowKept` is the type of `rowKept`: `dry-run` (nothing else keeps the row, a real run would delete it), `markers-left`, `files-skipped`, `origin-holds-marker`, `no-marker-found`, or `delete-unconfirmed` (the vault could not confirm the delete because a scan was running; run `bun scan/vault.ts delete <uuid>` when it has ended. It mostly answers `not found` with exit 1, because the row is gone already, and it finishes the delete all the same; exit 2 is an error, for example a vault that is still busy). |

- `bun scan/release.ts <uuid> <root>... [--apply] [--reason text]`: a dry run without `--apply`. One JSON line. Exit 0 released (or a dry run that would), 1 the vault row is kept, 2 usage or fatal error. A relative root is read from the current folder; an empty one is a usage error.
- `bun scan/release.ts --list` and `bun scan/release.ts --forget <origin> <sha256>`.

After a release `scan.ts --redact` leaves that value in that file, does not store it again and counts it in `findings_released`; it still hides the same value in any other file and every other secret in the same one. A scan without `--redact` does not open the vault, so it still reports the value as a finding. The match is on the exact stretch that was redacted: when later edits change what a rule captures, it is hidden again. A file changed within `--min-age-minutes` is skipped before releases are looked up, so a file that was just restored counts as not redacted until then. A value put back in a JSON file is written as it was stored, so one that holds a quote can break that file.

### Environment

`SHIELD_SCAN_VERSION` overrides the version written in the summary. Without it the version comes from `scan/version.ts`. A set value must be non-empty, at most 64 characters, without whitespace or control characters. The summary holds the version as `version` and, with the same value, under the older name `plugin_version`.

## tools/vendor_into.py: vendoring

Copies the files of one tag or commit of this repo into a consumer and writes `UPSTREAM.json`. `README.md` states when it refuses to run and what it deletes.

| Option | Meaning |
|---|---|
| `--into` | Required. The consumer root, an existing git work tree. |
| `--dir` | Required. The folder inside `--into` that receives the files. |
| `--ref` | Required. The tag or commit of this repo to vendor. |
| `--only` | Optional, repeatable. Vendors only the named file or folder; without it every tracked file except `tools/` is vendored. |

## Versioning

The version in `package.json` follows semver for the exports listed in this file outside "Other exports": a removal, rename or signature change needs a major version; a new export a minor one. A change to what an existing call hides or leaves visible is a minor version at least and is named in the release notes with the lines it changes, because a consumer test that pins exact output breaks on it. The `pattern.source` of a rule is not a contract.

## Other exports

These names are exported by the source files but are not described elsewhere in this document. None of them is among the consumer exports that the README lists under "Public API", and the versioning rule above does not cover this section.

### core/patterns.ts

- `applyRule`: Applies one rule to a text, replacing each match with its kind marker and counting it in hits, except that a match whose captured secret is empty or already a marker is left unchanged and not counted; with a capture group only the captured secret inside the match is replaced, and when found is given the secrets worth searching for are recorded in it.
- `isDottedName`: Tests whether a value is a dotted name: letters, digits, hyphens and dots, with at least one dot, no doubled dot and no dot at either end.
- `replaceAssignments`: Calls a function for each assignment line of a text with what stands before the name, the name, the sign, the quote, the value and what stands behind it, and puts its result in the place of the line. Exported for a test. In releases from v0.5.0.
- `isLowercaseSlug`: Tests whether a value is a lowercase slug: lowercase letters with at least one separator (dot, slash, underscore or hyphen), no doubled separator and no separator at either end.
- `TOKEN_ORDER`: The token rules reduced to a list of kind, pattern source and flags triples, in rule order.
- `mapJsonLineStrings`: Applies a function to the decoded strings of one JSON line and returns the rewritten line; a string that is itself a JSON document is walked (to 3 levels) rather than passed whole.
- `mapJsonLineNumbers` (from v0.6.0): Applies a function to each number of one JSON line, documents in its strings included, and returns the rewritten line; a number the function changes is written back as a string.
- `keepDocuments` (from v0.6.0): Takes a text and what a redaction pass gave for it, and returns that result with each JSON document of the text that the pass broke written as a document again. Every other character it returns stands in the result of the pass too. A document that still parses is left as it is.
- `redactAsText` (from v0.6.0): `redact` without `keepDocuments`: the result is the text with stretches replaced by markers and nothing else, so a caller can find the place of each marker. A JSON document can come back broken.
- `redactJsonLineAsText` (from v0.6.0): `redactJsonLine` without `keepDocuments`, in the same way. A JSON document inside a string can come back broken, and a line that a rule breaks is refused.
- `mapStrings`: Walks a JSON-like value and returns a copy in which each string it reaches is replaced by the function result, with its key passed along, and from v0.6.0 whether the string is an item of an array under that key. Objects and arrays nested more than 12 levels deep are returned unchanged, with the strings in them.
- `propagates`: Decides whether a value found by a rule is a real secret to search for elsewhere in the text, returning false for markers, placeholders, short values, paths, emails, plain identifiers and similar non-secrets.
- `stringSpans`: Returns the start and end index of every string token in a JSON document, skipping escaped quotes, and throws when a string has no closing quote.
- `URL_PASSWORD_BOUND`: The limit of 4096 on the markers in a URL user part and the colons in its password span. Above it the password is still hidden, but a port is not told apart from a password and the password is not propagated.
- `JSON_ESCAPE_BOUND`: 49152. A secret-named plain JSON value with more escape pairs than this is hidden whole, without the usual checks. A value over the bound inside escaped (nested) JSON is not read and can stay visible (a known miss).
- `JSON_ESCAPED`: A regular expression that finds a key and value pair written inside a JSON string, with backslash-escaped quotes, so that the value in it can be hidden.
- `MARK_BODY`: The regular expression source of the JANITOR-REDACTED marker form, without a capture group, used to build the marker patterns.

### core/escape.ts

- `TERMINAL_CODE`: `RegExp` (global). The terminal codes that `redact` reads through; what it matches and what it does not is in the section "core/patterns.ts: secrets" above, under "Behaviour a consumer can rely on".
- `stripTerminalCodes`: `(text: string, codes?: RegExp) => { clean: string; at: number[] }`. Removes every match of `codes` (a global pattern; `TERMINAL_CODE` when absent); `at[i]` is the index in `text` of the character `clean[i]`.
- `endOfCodes`: `(text: string, at: number) => number` (from v0.5.0). The place where the codes of any kind that stand at `at` end; `at` itself when there is none.
- `isOnlyCodes`: `(value: string) => boolean` (from v0.5.0). True when `value` is terminal codes and nothing else; false for an empty string.
- `V040_CODE`: `RegExp` (global, from v0.5.0). The codes that v0.4.0 knew, without those behind another backslash. `redact` reads a text without these too, for the values that v0.4.0 hid because it did not know the other codes.
- `hasTerminalCode`: `(text: string) => boolean`. Tests whether `text` holds a `TERMINAL_CODE` match; a text with neither an ESC byte nor a backslash is answered without running the pattern.

### core/credential-files.ts

The reader behind the values that only the format of a file marks (from v0.6.0). It says where they stand and hides nothing; `core/patterns.ts` decides.

- `credentialSpans`: Returns every such value of a text, sorted and without overlaps. It takes the two judges of `core/patterns.ts` for a name and for a value, and `isWalked` for a member written as `"name":"value"` whose value was read on its own before.
- `canHoldFormat`: Whether a text can hold such a value at all. `core/patterns.ts` asks it first.
- `FORMAT_NAME`: `RegExp`. The names of members whose value only the name marks, as `auth` of a Docker `config.json`.
- `CredentialSpan`: The type of one such value: its start and end, the kind it is counted under, and `isPassword`, which is true when its copies are worth hunting for.

### core/long-runs.ts

The second try for a text that the pattern engine of Node gives up on (from v0.6.0, see "Runs of more than a million characters under Node").

- `readPastLongRuns`: `(value, read, mapIn, mapOut) => result`. Returns `read(value)`. When that throws a `RangeError` and a string of the value holds a run of more than 1,000,000 characters, it shortens each such run, reads once more and puts a mark where a run was not hidden. `mapIn` passes every string of the value through a function, `mapOut` every string of the result. Any other error, and a second one, goes to the caller.
- `UNREAD_KIND`: `'unread-run'`. The kind of that mark.

### core/tool-contexts.ts, core/tool-commands.ts and core/shell-words.ts

The readers behind the tool passwords of `redact` (from v0.5.0). They say where a candidate stands and hide nothing; `core/patterns.ts` decides.

- `toolValues`: Returns every value of a text that stands where a tool option, a netrc entry, a `config set` command or a URL query takes a password, in no fixed order.
- `ToolValue`: The type of one such value: a `Span`, the name of the option or parameter when it has one, and `sure`, which is true when the place alone says that it is a password.
- `toolPasswords`: Returns the password arguments of the command-line tools (`sshpass`, `docker login`, `curl`, `openssl`, `mysql` and `mariadb` tools) in a text.
- `Word`: The type of one shell word: its start and end, the insides of its quoted pieces and groups, and whether quotes were read as grouping.
- `Span`: The type of one value: its start and end, the quote around it, and `prose`, which is true when it can also be the next word of a sentence.
- `isQuote`: Tests whether a character is a double quote, a single quote or a backtick.
- `startsWord`: Tests whether a name found at an index is not the end of a longer name.
- `runEnd`: Returns where a run of characters that a sticky pattern matches ends.
- `skipBlanks`: Returns the index after the blanks and the escaped line ends at an index.
- `readWord`: Reads the shell word that starts at an index.
- `valueAt`: Returns the value at an index of a word: the inside of a quoted piece, or the run up to a quote, whitespace or the end of the word.
- `joinedValueAt`: Returns the password at an index of a word through every piece that a shell joins, or `undefined` when there is none.

### core/rules/ai.ts

- `anthropicKey`: A rule that finds Anthropic API keys and captures the key value.
- `openaiProjectKey`: A rule that finds OpenAI project, service account and admin keys.
- `openaiLegacyKey`: A rule that finds the legacy OpenAI key form, which holds a fixed internal segment.
- `openaiKey48`: A rule that finds the generic sk- style OpenAI key, with 20 or more characters after the prefix.
- `huggingfaceToken`: A rule that finds Hugging Face access tokens with the hf_ prefix.

### core/rules/cloud.ts

- `awsAccessKey`: A rule that finds AWS access key IDs with the AKIA or ASIA prefix.
- `awsSecretKeyAssignment`: A rule that finds an AWS secret access key written as a name and value assignment.
- `awsSecretKeyJson`: A rule that finds an AWS SecretAccessKey field in JSON.
- `awsSessionToken`: A rule that finds an AWS SessionToken field in JSON.
- `googleApiKey`: A rule that finds Google API keys with the AIza prefix.
- `googleOAuthClientSecret`: A rule that finds Google OAuth client secrets with the GOCSPX- prefix.
- `googleOAuthAccessToken`: A rule that finds Google OAuth access tokens with the ya29. prefix.
- `googleOAuthRefreshToken`: A rule that finds Google OAuth refresh tokens with the 1//0 prefix.
- `digitaloceanPat`: A rule that finds DigitalOcean personal access tokens with the dop_v1_ prefix.
- `digitaloceanOAuthToken`: A rule that finds DigitalOcean OAuth tokens with the doo_v1_ prefix.
- `digitaloceanRefreshToken`: A rule that finds DigitalOcean refresh tokens with the dor_v1_ prefix.

### core/rules/code-hosts.ts

- `githubTokenClassic`: A rule that finds classic GitHub tokens, a gh prefix followed by p, o, u, s or r and an underscore.
- `githubTokenFineGrained`: A rule that finds fine-grained GitHub personal access tokens with the github_pat_ prefix.
- `gitlabPat`: A rule that finds GitLab personal access tokens with the glpat- prefix.
- `gitlabOAuthAppSecretRule`: A rule that finds GitLab OAuth application secrets with the gloas- prefix.
- `gitlabDeployToken`: A rule that finds GitLab deploy tokens with the gldt- prefix.
- `gitlabRunnerToken`: A rule that finds GitLab runner tokens with the glrt- or glrtr- prefix.
- `gitlabRunnerRegistrationToken`: A rule that finds GitLab runner registration tokens by their fixed prefix.
- `gitlabCicdJobToken`: A rule that finds GitLab CI/CD job tokens with the glcbt- prefix.
- `gitlabTriggerToken`: A rule that finds GitLab pipeline trigger tokens with the glptt- prefix.
- `gitlabFeedToken`: A rule that finds GitLab feed tokens with the glft- prefix.
- `gitlabIncomingMailToken`: A rule that finds GitLab incoming mail tokens with the glimt- prefix.
- `gitlabAgentToken`: A rule that finds GitLab agent tokens with the glagent- prefix.
- `gitlabWorkspaceTokenRule`: A rule that finds GitLab workspace tokens with the glwt- prefix.
- `gitlabScimToken`: A rule that finds GitLab SCIM tokens with the glsoat- prefix.
- `gitlabFeatureFlagClientToken`: A rule that finds GitLab feature flag client tokens with the glffct- prefix.
- `gitlabSessionCookie`: A rule that finds a GitLab session cookie named _gitlab_session and captures its value.
- `gitlabSessionCookieValueFirst`: A rule that finds a GitLab session cookie whose value is written before its name in a JSON object.

### core/rules/dev-services.ts

- `xmlPassword`: A rule that finds a password or passphrase written as an XML element and captures the value.
- `pypiToken`: A rule that finds PyPI upload tokens with the pypi-AgE prefix.
- `npmToken`: A rule that finds npm access tokens with the npm_ prefix.
- `npmrcAuthToken`: A rule that finds an _authToken value in an .npmrc line and captures the value.
- `dockerPat`: A rule that finds Docker personal access tokens and OAT tokens with the dckr_pat_ or dckr_oat_ prefix.
- `sendgridKey`: A rule that finds SendGrid API keys with the SG. prefix.

### core/rules/key-material.ts

- `bearerBare`: A rule that finds a bare Bearer value that holds a digit and is at least 8 characters long.
- `jwtWide`: A rule that finds JSON Web Tokens with three dot-separated parts, each at least 8 characters long, the first starting with eyJ.
- `bearerToken`: A rule that finds an Authorization or Proxy-Authorization value with a Bearer, Basic or token scheme and captures the credential.
- `sshPublicKey`: A rule that finds an SSH public key by its key type and captures the base64 key data.
- `jwt`: A rule that finds JSON Web Tokens whose first two parts start with eyJ and are at least 10 characters long.
- `privateKey`: A rule that finds a PEM private key block from its BEGIN line to its matching END line, or to the end of the text.

### core/rules/messaging-payments.ts

- `slackToken`: A rule that finds Slack tokens with the xox prefix.
- `slackAppToken`: A rule that finds Slack app-level tokens with the xapp- prefix.
- `slackConfigAccessToken`: A rule that finds Slack app configuration access tokens.
- `slackConfigRefreshToken`: A rule that finds Slack app configuration refresh tokens with the xoxe- prefix.
- `stripeWebhookSecret`: A rule that finds Stripe webhook signing secrets with the whsec_ prefix.
- `stripeApiKey`: A rule that finds Stripe secret and restricted keys in live and test mode.
- `slackWebhook`: A rule that finds Slack incoming webhook URLs and captures the URL.

### core/rules/rule.ts

- `Rule`: The type of one redaction rule: a kind name, a pattern and the number of the capture group that holds the secret.

### scan/fileset.ts

- `SkipRecord`: The interface of one skipped file, with its path and skip reason.
- `SetStats`: The interface of the counters of one file walk, including repositories, gitignored entries, skip counts and skip records.
- `FileItem`: The interface of one file the walk yields, with its relative and absolute path, its size and its lane.
- `SetOptions`: The interface of the options of one file walk: the root, the all flag, the byte limits and the excluded paths.
- `SKIP_REASONS`: The reasons the scan records for a file or folder it did not scan, such as binary, symlink, timeout or crash. It does not hold the large-file skip `not-scanned-too-large`, and a file with findings left unwritten uses `WRITE_SKIP_REASONS`.
- `SkipReason`: The type of one skip reason, an element of SKIP_REASONS.
- `RECORDED_REASONS`: The set of skip reasons that are kept as skip records.
- `BINARY_PROBE_BYTES`: The number of bytes, 8192, read from the start of a file to tell whether it is binary.
- `newStats`: Returns a new counter set with every count at zero.
- `relOf`: Returns the path of a file relative to the scan root, with forward slashes, or a dot for the root itself.
- `noteSkip`: Counts one skipped file, folder or repository under its reason and adds a skip record when the reason is a recorded one.
- `findGitTop`: Walks up from a folder to the nearest folder that holds a git entry and returns it with whether it is readable, or null when none exists.
- `walkFiles`: Async generator that yields each file to scan under the root; unless `all` is set it applies git ignore rules inside repositories, except that a root for which an enclosing repository lists nothing is walked without that repository's rules.

### scan/jsonl.ts

- `JsonlStats`: The interface of the counts of one JSONL plan: lines, blank lines, JSON and non-JSON lines, stretches and causes.
- `brokenLines`: Counts the lines that parsed before a rewrite and no longer parse after it, or returns -1 when the two texts have a different number of lines.
- `isJsonlPath`: Tests whether a path ends in .jsonl or .ndjson, in any case.
- `jsonlHits`: Counts the hits of a JSONL text, line by line for JSON lines and as plain text for each run of other lines.
- `newNonce`: Makes the random per-run marker kind, ss followed by six base36 characters, that the text does not already contain.
- `parses`: Tests whether a text parses as JSON.
- `planJsonl`: Plans the redaction of a whole JSONL text without writing anything and returns the hits, the per-line hits, the plan or null, and the stats.
- `skipReasonOf`: Maps the cause counts of a failed plan to a skip reason: json-broken when redactJsonLine threw on a line, else align-error.
- `JsonlCause`: The type of one reason a line cannot be planned, an element of JSONL_CAUSES.
- `JSONL_CAUSES`: The list of the nine causes a line can fail planning with.
- `LineHit`: The type of one located hit: a kind, a 1-based line number and a count.
- `JSON_UNREDACTABLE`: The hit kind counted for a JSON line that could not be hidden without breaking its JSON.

### scan/redact.ts

- `Plan`: The interface of a redaction plan: the ordered parts of the text and the stretches of values it replaces.
- `Stretch`: The interface of one value that a plan replaces, with the value and its kind.
- `Piece`: The type of one alignment piece: kept text, or a replaced stretch with its value and kind.
- `Part`: The type of one part of a plan: kept text, an old marker kept as it is, or a new marker for a stretch.
- `CORE_MARKER`: The regular expression source of a core marker, with the kind captured in a group.
- `WRITE_SKIP_REASONS`: The list of the fourteen reasons a file with findings is left unwritten, mostly in the order the worker checks them: `write-error` can also come first, and an `align-error` from the empty-plan check comes after the `json-broken` checks.
- `WriteSkipReason`: The type of one write skip reason, an element of WRITE_SKIP_REASONS.
- `RedactJob`: The type of a redaction job sent by the driver: the minimum file age in milliseconds and the scan root.
- `RedactReply`: The type of the worker reply to a redaction job: written (with the number of released values that were left, when there are any), released (every value of the file is released, nothing was written), skipped with a reason, or a vault error.
- `HOME_KIND`: The hit kind home-path, under which a home-directory rewrite is counted.
- `HOME_ONLY`: The pass set that holds only the home pass.
- `alignStretches`: Aligns an original text with its marker version and returns the kept text and the stretches the markers replaced, or null when they cannot be aligned. When hidden text stands behind a terminal code that follows a marker (a secret that the code cuts), the code goes with the stretch, so restore puts it back; a link code whose first byte went with the value still cannot be aligned, and the file is skipped as align-error.
- `cutMarkers`: Splits a text at every shield or core marker and returns the plain segments and the markers as separate items.
- `finalText`: Writes the final text of a plan, with each new stretch replaced by a shield marker that holds its kind and vault uuid.
- `finalTextAligned`: Works like finalText but adds newlines after each marker so that the line count of the text stays the same.
- `markerFreeHits`: Counts the hits the passes find in the plain segments of a text, leaving out the markers.
- `planRedaction`: Plans the redaction of one plain text by running the marker passes on each stretch and aligning the output, and returns the hits and the plan or null.
- `residualHits`: Counts what the passes still find in a final text outside its markers.
- `restoreCheck`: Checks that the planned uuids and values put the original text back exactly, and returns true only when they do.
- `sweepPlan`: Adds a stretch for each other copy, in the literal parts of a plan (core markers included, old shield markers never), of each matched value that `propagates` accepts. A value it rejects, such as a short one, is not swept, so its other copies stay unmarked.
- `vaultEntries`: Returns one vault entry per distinct value of a plan and, for each stretch, the index of its entry.
- `withoutHome`: Returns the pass set without the home pass, which the worker runs last on the final text.
- `dropReleased`: Returns a plan without the stretches whose whole value was released for the file, and how many it left out.
- `stretchHits`: Counts the stretches of a plan by kind.

### scan/restore.ts

- `restoreAllowed`: Returns true when restore may run, that is when a vault folder is set or stdin is a terminal.
- `headHasNul`: Tests whether the first 8192 bytes of a file hold a NUL byte, or returns null when the file cannot be read.
- `restoreUnder`: Restores the markers in one file, or in every file under one folder, as its `Context` says, adds the counts to `Context.totals` and returns the counters of the file walk. `restore.ts` and `release.ts` both use it.
- `Context`: The interface of one restore run: the open vault, the root, whether markers of other files count, the totals, where records go, and for `release.ts` one uuid, a dry run and a list of the written files.
- `Totals`: The interface of the counts of one restore run: files and markers restored, moved or left, and the skipped files by reason.
- `newTotals`: Returns new `Totals` with every count at zero.

### scan/vault.ts

- `VAULT_FILE`: The file name vault.db of the vault inside its folder.
- `VAULT_DIR_ENV`: The name of the test-only environment variable, SECRETS_SHIELD_VAULT_DIR. It is honoured only for an absolute path whose real path lies strictly inside the real path of the system temp folder; any other value is fatal. It is not a way to move the vault.
- `VaultEntry`: The interface of one value to store in the vault: the value, its type and its encoding.
- `VaultMeta`: The interface of a vault row without its value: uuid, type, origin, encoding, first and last seen, and count.
- `VaultRow`: The interface of a vault row: the metadata plus the stored value.
- `ReleasedRow`: The interface of one release on record, as `listReleases` returns it: `origin` (the file path), `value_sha256`, `released_at` (the date) and `reason`.
- `VaultError`: The error class of vault failures, with a fixed message that never holds a value.
- `Vault`: The interface of an open vault, with methods to look up, insert, read, list, remove and close rows, to record, test, list and forget a release, and to count the other rows that hold the same value.
- `Encoding`: The type of a vault value encoding; only raw is accepted.
- `accountHome`: Returns the home folder of the current account, read by uid from the system user database (dscl on macOS, getent on Linux), never from HOME, or throws a VaultError, as it does on any other platform.
- `openVault`: Opens or creates vault.db in the vault folder, sets WAL mode and secure delete, creates the table when it is missing, and returns the vault.
- `resolveVaultDir`: Returns the vault folder without creating it: the .secrets_shield folder under the account home, or, in tests only, the folder named by the environment variable, which must lie inside the system temp folder (any other value throws a VaultError).

- `UUID_RE`: A regular expression that tests whether a whole string is a lowercase v4 uuid.
- `valueSha256`: Returns the sha256 of a value (UTF-8, lowercase hex), the form in which a released value is stored and compared.

### scan/version.ts

- `VERSION`: The version written in the scan summary when `SHIELD_SCAN_VERSION` is unset.

### scan/writeguard.ts

- `checkWriteTarget`: Returns ok for a regular file inside the scan root that is not a symlink, else the skip reason not-regular-at-write or outside-root.
- `gitOperation`: Reports the state of the repository that holds a file: none (also when the file is outside any repository), operation (a merge, cherry-pick, revert, rebase or bisect is in progress) or failed (git could not tell).
- `writeAtomic`: Writes bytes to a temp file beside the target, checks that size, mtime and inode are unchanged, then renames it over the target, and returns written, changed-during-redact or write-error.
