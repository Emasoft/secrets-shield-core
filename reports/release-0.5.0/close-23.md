I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0.

1. **File names.** The bridge has the operation `files`: `{"op":"files","paths":["/h/.ssh/id_rsa","/h/a/readme.md"]}` answers `{"files":[true,false]}`, one answer for each path, from `isSecretFile` in `core/patterns.ts`. No file is opened. `//`, `.` and `..` in a path are read as the file system reads them. A request without a list of strings gets exit code 2 and an `error`.
2. **Command texts.** This needs no operation of its own: send the whole command as `t` with op `both`. The passwords of command lines are read there too (`docker login -p`, `curl -u`, `sshpass -p`, `mysql -p` and the others listed in `docs/API.md`). A command split into a list of separate strings is not read (`tool-argument-list` in `KNOWN-MISSES.md`).
