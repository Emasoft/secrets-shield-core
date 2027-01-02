I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0. The 42 shapes of this issue are a test of their own (`core/tests/issue-7-table.test.ts`): 34 are hidden by default, 7 only with the new option `unlabeled`, and 1 stays visible as an accepted miss (`password=shortpassword`, `weak-word-value` in `KNOWN-MISSES.md`).

By request:

1. Each of the 20 undocumented shapes is hidden, by default or with the option.
2. An assignment that opens the line and `name: value` inside quoted text are read, and URL query parameters with a secret name when the value looks like a secret.
3. A password that only its place gives away is hidden, from 3 characters on, after `sshpass -p`, `docker login -p`, `curl -u`, `openssl -k` and `-pass`, glued `mysql -p`, and in a netrc entry with a login. After `config set <secret name>` a value is hidden when it looks like a secret; a short word stays visible.
4. `secrets: { unlabeled: true }` in `redactAll`, or `"unlabeled": true` in a bridge request, hides long tokens without a name. It is off by default, because it hides checksums too.

Known limits, each an entry of `KNOWN-MISSES.md`:

- `json-string-not-decoded`: in JSON that is not one whole line (pretty-printed, or with other text on its line) `redactText` and `redactDeep` leave an assignment visible when it stands behind a written line end or tab, or when its value is in escaped double quotes. `redact`, `redactAll` and the file scanner in files that are not `.jsonl` or `.ndjson` miss both forms in any JSON. v0.4.0 does the same.
- `tool-argument-list`: a tool password that starts with `$`, `%`, `{` or `<` stays visible, and a command split into a list of separate strings is not read.
