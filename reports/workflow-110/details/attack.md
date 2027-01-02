# Attack on core/credential-files.ts (frozen copy NEW), secrets-shield-core#110

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The copy `s/patched.ts` was not kept. The exact input of an item stands in its program, not always here.

`<v>` is a value made up at run time, `<mark>` is the redaction mark. NEW=NEW, BEFORE=BEFORE. Scripts are in `s/` next to this file:
`a.ts` ordinary text, `b.ts` real forms, `c.ts` and `c2.ts` time, `d.ts` state, `p.ts` prototype on the copy `s/patched.ts`.
Each comparison had a planted difference or a planted miss, and it was seen. None of these faults was found in
KNOWN-MISSES.md (searched for #110, credential-files, .pgpass, _auth, block scalar, LS0t, kubeconfig, dockerconfig).

No case was found where NEW shows a value that BEFORE, V050 or V040 hides. JSON lines that parsed still parsed (48 lines, 3 entry points).

## Faults, worst first

### F1 speed: quadratic on backslashes when the text holds `auth`
- Input: `auth` followed by a long run of `\`.
- Full redact: NEW 353 ms (25 KB), 1381 ms (50 KB), 7270 ms (100 KB). BEFORE 8, 10, 17 ms.
- Cause: the leading `\\*` of DOCKER_AUTH is retried from every backslash.
- Change: `/"auth\\*"\s{0,8}:.../g` (drop the leading `\\*`; the span is taken from the value, so nothing else moves).
- Prototype: 0 ms at 400 KB, same spans on the Docker forms.

### F2 speed: quadratic on many base64 key heads, one per line
- Input: lines of 64 characters, each starting `LS0tLS1CRUdJTi` + a private-key continuation.
- Full redact: NEW 83, 197, 621, 2944 ms at 50, 100, 200, 400 KB. BEFORE 15, 21, 40, 87 ms.
- Cause: every head walks all the lines below it; the overlaps are dropped only afterwards.
- Change: `let done = 0`; `if (m.index < done) continue`; after the walk `done = end`.
- Prototype: 5 ms at 400 KB, same spans.

### F3 miss: a secret block inside another block is never read
- Input: `data: |` / `  <name>: |` / `    <v>`, where `<name>` is a secret name such as the one for passwords. Also `script: |` outside. NEW shows `<v>`.
- Cause: YAML_BLOCK consumes the first value line, which is the inner header.
- Change: put the value line in a lookahead: `...\r?\n(?:[ \t]*\r?\n)*(?=([ \t]+)(\S[^\r\n]*)(\r?\n|$))`, and take `start` as `m.index + whole.length + indent.length`.
- Prototype: both found; same spans on the other YAML forms. The same change also reads a blank line before the value (F4a).

### F4 miss: other YAML forms
In the inputs `K` stands for a secret name and `/` for a line break.

| id | input | change |
|---|---|---|
| a | `K: \|` / empty / `  <v>` | in F3 |
| b | `K: \|` / `    <v>` / `  # note` / `b: 1` (a real comment, less indented than the value) | in the next-line test, pass over a `#` line whose indent is less than the value's |
| c | `K : \|`, `K: !!str \|`, `K: &a \|`, `app.io/K: \|` | allow `[ \t]*` before the colon, one tag or anchor, `/` in the name |
| d | `Ks:` / `  - \|` / `    <v>` ; a diff `+` block ; `cat -n` output | leave, record as known misses |

Only F4a was tried in the prototype.

### F5 broken output and miss: .pgpass
- A quote in the password (host `h`, port `5432`, database `d`, user `u`, password `<a>` and `<b>` with a quote between them) becomes `h:5432:d:u:<mark>"<b>`, so the tail shows behind a mark. Same with `'`.
- Missed whole: `<a>\:<b>` (the escaped colon of the format), a trailing space, a BOM on line 1, an indented line (heredoc), a host with `_` (`db_primary`, usual in compose files), `/socket/dir`, bare or escaped IPv6, user `DOM\\admin`, `echo <line> >> ~/.pgpass` unquoted, `cat -n` and `grep -n` output, a ` # comment` behind (libpq would read that as part of the password, so low).
- Change: two regular expressions. Bare line: `^[ \t]*HOST:PORT:DB:USER:((?:\\[^\r\n]|[^\s:\\]){3,200})(?=[ \t]*\r?$)` with `_` in HOST. Quoted string: the present one, closed by the same quote that opened it (`(?<=(["']))...(?=\1)`).
- Prototype of the bare-line one: escaped colon, `"` and `'` taken whole; 4 ms at 400 KB. The quoted one, and its effect on ordinary text, were not tried.

### F6 miss: npm and yarn
| input | change |
|---|---|
| `NPM_CONFIG__AUTH=<b64>`, `export npm_config__auth=<b64>`, `npm publish --_auth=<b64>` | let the look-behind pass `npm_config_` (any case) and `--` |
| `npm config set "//r/:_auth" "<b64>"` | allow `["']?` behind the name |
| `npmAuthIdent: "user:<v>"`, unquoted, or in base64 | its own rule: value with a colon, or base64 of a login |
| `_password=<b64>` of a value with a non-ASCII letter or a tab | decode as UTF-8 for `_password` |

Not tried.

### F7 miss: Docker logins and the Kubernetes pull secret
- `"auth": "<b64>"` is shown when the decoded login ends in a newline (`echo u:p | base64`), has a non-ASCII character, an empty user or a user with a space.
- `\/` inside the base64 (PHP json) shows it.
- `.dockerconfigjson: <b64 of config.json>` is shown.
- Change: strip a final newline and decode as UTF-8 in the Docker test, `^[^:\x00-\x1f]*:(?!//)[^\x00-\x1f]{3,}$`; allow `\/` in the class; add the `.dockerconfigjson` key. The `(?!//)` also ends one false hit of F9c. Not tried.

### F8 miss: wrapped key data
- Wrapped at 48 columns: 9 of 10 lines stay (the walk starts only behind 60 characters).
- A JSON text with a written `\n` inside the string read by `redact`, `\` line ends, diff `+` lines, `cat -n`: 6 of 7 lines stay. `redactJsonLine` hides the JSON form.
- A blank line or `Bag Attributes` before BEGIN inside the base64: shown.
- Change: walk from 32 characters on, while the lines are as wide as the first; accept a written `\n` as a line end. Not tried.

### F9 hidden too much (BEFORE, V050, V040 leave all of these)
`a.ts` ran 82 ordinary texts; NEW changed 40.

a. Block scalar under a secret name, any one word with no space. Under `secrets: |` (docker build-push in CI): `id=npmrc,src=.npmrc`, `npmrc=./x/.npmrc`, `github_token=GITHUB_TOKEN`, `secret/data/ci/npm`. Under other secret names: `/run/secrets/db_pw`, `~/.aws/credentials`, `/var/lib/data`, `Required.`, `Bearer`, `X-Api-Key`, `GIT_AUTH_TOKEN`, `my-app-db-credentials`, `[A-Z_]+`, `minLength=8,maxLength=64`, `exit_code==0`, `ENC[AES256_GCM,...]`.
  The found value also spreads: the `id=npmrc,src=.npmrc` line and a later `run:` line with the same text are both hidden.
  Change: in this pass skip a line that is a path, `name=value` (`^[A-Za-z_][\w.-]*=(?!=*$)`), starts `ENC[`, or is one capitalised word with an optional dot; skip names ending `-files`, `-envs`.
b. Five colon fields with a port of 543x or 6432, or a strong fifth field: `db:5432:LOG:statement:checkpoint`, `config.py:6432:class:Meta:abstract=True`, `main.go:12:undefined:Foo:DidYouMeanBar2`, `"urn:1:isbn:book:Vol2EditionABcd"`, `GET "user:1001:profile:cache:V2hashAbCdEf"`. The grep value spreads to its other places.
  Change: skip a host that ends in a source extension, and a database field that is a log level. The urn and redis forms remain, record them.
c. `{"auth": "<base64 of http://...>"}`, `basic:none`, `scope:read write`: hidden as a login. The first ends with `(?!//)` in F7.
d. `grep -q '^LS0tLS1CRUdJTiBQUklWQVRFIEtFW' f`: the 40-character head alone is hidden as a key. Change: ask for 80 characters before a span counts (do together with F8).

None of the F9 changes was tried.

### F10 small: overlap and the line after a key
- The last filter drops a span that overlaps in part: a secret-name block whose line is `x=<first 64 of a key>`, with the rest of the key at column 0, gives only the block span, and 6 of 7 key lines stay (BEFORE 7). Contrived. Change: lengthen the earlier span to the later end.
- A wrapped key whose last full line has no `=` takes a following line of one word (`done`, `else`, `kind`, `EOF1`) with it.

## State (d): no fault
Same result twice; a second run of redact, redactText and redactJsonLine changes nothing and counts nothing (7 forms). redactDeep hides `auth` and nested Docker logins and is stable. redactAnsi hid every coloured form tried. The global expressions are used through matchAll, and KEY_LINE sets lastIndex before each use. `redactDeep({_auth: <b64>})` is shown by NEW and BEFORE.

## Times (c) of the pass alone, judges stubbed to true, ms at 50/100/200/400 KB
| text | ms |
|---|---|
| `a:` | 2/4/7/14 |
| `\|`, spaces, digits, newlines, quotes | 0/0/0/0 |
| `LS0tLS1CRUdJTi` | 1/2/6/11 |
| .pgpass lines / almost / quoted / quoted host | 4/3/8/15 ; 7/8/16/30 ; 1/3/5/11 ; 3/6/12/24 |
| Docker / almost / spaces | 5/6/20/30 ; 3/6/11/22 ; 2/5/9/19 |
| npm / almost / spaces | 2/5/7/10 ; 3/6/12/24 ; 4/8/15/32 |
| YAML block / almost / headers / blank run / `#` run | 4/6/12/22 ; 3/5/11/20 ; 3/5/10/21 ; 2/5/10/19 ; 2/3/7/13 |
| key lines / key then spaces / full lines | 0/1/1/3 ; 1/3/5/11 ; 1/3/4/9 |
| **backslashes with `auth`** | **1817/7379/stopped** |
| **one wrapped key head over and over** | **16/32/141/567** |
| **a key head on every line** | **49/198/795/2877** |
