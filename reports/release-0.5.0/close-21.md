I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0. The passwords of `docker login -p`, `curl -u` and `curl --user` are hidden through the bridge ops `jsonl`, `all`, `both` and `ansi` and without an op (op `home` rewrites home paths only), also behind other options (`docker -D login`, `curl -nu`). Tests: `core/tests/tool-contexts.test.ts`.

Still visible: a password that starts with `$`, `%`, `{` or `<`, and a command split into a list of separate strings (`tool-argument-list` in `KNOWN-MISSES.md`).
