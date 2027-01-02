---
trdd-id: HRAM63SV
title: A clean library project with an installable GitHub release
column: complete
status: archived
created: 2027-01-02T11:08:56+0100
updated: 2027-01-02T13:17:47+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: infra
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2027-01-02T11:08:56+0100
---

# A clean library project with an installable GitHub release

Owner order, 2027-01-02 (verbatim): "this is not a plugin at all. this is a library used by plugins! remove all plugins references, make this a clean library project, with a github release that any plugin can install as dependency!"

## Measured before the change

v0.4.3 was installed from GitHub into an empty project with bun and with npm. `import "secrets-shield-core"` fails in both. `import "secrets-shield-core/core/patterns.ts"` works under bun and fails under Node 26, which does not strip types inside `node_modules`. The release carries `redact_bridge.mjs` only. An install without a tag takes 0.3.0 from `main`. Consumers use the library as copied files or through the bridge file.

## Design

1. `core/index.ts` is the entry point. It exports every name that the README lists for consumers.
2. `package.json` gets `exports`. Under bun they lead to the sources. Elsewhere they lead to `dist/`, built by `tsc`, with type files. The deep paths that work today (`secrets-shield-core/core/patterns.ts`) stay valid.
3. A release carries the package (`.tgz`), one file with the whole library (`secrets-shield-core.mjs`, for a project that can only import files inside its own folder), the bridge file, and a checksum for each.
4. `tools/vendor_into.py` stays: two consumers use its pin.
5. Names of single plugins and of their host go out of the sources, tests, documents and the description on GitHub.

Rejected: a registry package (npm), because nobody asked for a second place of publication. Built files in git, because they double each change. Only the bridge file as today, because it costs a process for each caller.

## What stays, with the reason

- The marker `[JANITOR-REDACTED:<kind>]`: consumers search for it, so a new name would break them.
- `NOTICE` and `LICENSE`: the licence of the first sources asks for the attribution.
- `plugin_version` in the scan summary: a consumer reads it. The same value also stands under `version`.
- `design/`, `reports/` and `tools/checks/`: the record of past work. They are not part of a release.

## Values that must be reached, set before the work

1. Code without comments is the same before and after the rewording, for each shipped file whose code is not changed on purpose.
2. The whole suite passes.
3. Package and single file load under bun, Node 20, 22 and 26, and hide a made-up token. Types resolve with `moduleResolution` `bundler` and `nodenext`.
4. Each name that the README lists for consumers can be imported from `secrets-shield-core`.
5. A search for plugin names in the packed files finds only what the list above allows.

## Approval log

- 2027-01-02T11:08:56+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2027-01-02T13:17:47+0100 — COMPLETE by main-agent@secrets-shield-core. archived as complete (from column dev).

## Progress

2027-01-02: v0.4.4 is released (3c710db8). All five values are met. redact_bridge.mjs is byte for byte the one of v0.4.3. The release file was installed from GitHub with bun and npm and loaded under bun 1.3.14 and Node 20.5.1, 20.20.2, 22.24.0 and 26.15.1. An install from a git address works under bun only, because dist/ is not in git. Suites: 1,606 pass on v041, 2,129 on next, 0 fail. Next step: tell the consumers. The owner decides about main.
2027-01-02, after the release: the whole suite passed on the released commit 3c710db8 itself (1,607 pass, 0 fail; the 1,606 above belong to 0e97ce35). The single file loads under Node 20.5.1 and 20.20.2 too. Open: v050 has neither the package nor the neutral wording, and the consumers were not told.
2027-01-02: told by an issue: ai-maestro-janitor #479, reports-sanitizer-plugin #26, jev-auto-allow #137, github_downloader #8, llm-externalizer-plugin #49. The private one was not told. The card stays in dev until v050 has the package and the wording. UBS, oxlint and the scanner gate ran on 0e97ce35 and 19e964cf; the one commit after them changed only package.json, README, the builder and its test.
2027-01-02, later: v050 has the package and the wording (d09186f0, e649b135, 2,013 tests pass), next records the merge (0e01aba5, 2,130 pass), and main holds the tree of v0.4.4 (#112). Nothing is left to do here. The consumers' answers are followed in card WCBH51UV.

## Acceptance

- [x] The code without comments is the same before and after the rewording (v041, v050 and next, each compared)
- [x] The whole suite passes on v041 (1,607), v050 (2,013) and next (2,130)
- [x] Package and single file load under bun and Node, and the types resolve (tools/tests/package.test.ts; by hand from the release under Node 20, 22 and 26)
- [x] Each name that the README lists can be imported from secrets-shield-core (package.test.ts)
- [x] No plugin name in the packed files apart from the list above
- [x] v0.4.4 is released, and main shows it
