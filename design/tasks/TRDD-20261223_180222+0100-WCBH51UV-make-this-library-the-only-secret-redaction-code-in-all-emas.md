---
trdd-id: WCBH51UV
title: Make this library the only secret redaction code in all Emasoft plugins
column: todo
status: tasked
created: 2026-12-23T18:02:22+0100
updated: 2027-01-02T11:26:26+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: infra
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-23T18:02:22+0100
---

# Make this library the only secret redaction code in all Emasoft plugins

Owner directive, 2026-12-23 (verbatim): "you must complete all TRDD and solve all open issues on the github repo. and you should coordinate with the janitor claude to make the secrets-shield-core the only library for all Emasoft owned plugins."

## Goal

Every Emasoft plugin that hides secrets uses a pinned release of this library. No plugin keeps a redaction core of its own or a copy that diverges.

## Inventory (GitHub code search of 2026-12-23, files not opened, so each row is to be confirmed with its maintainer)

| Repository | Today | Step |
|---|---|---|
| jev-auto-allow | release bridge file, v0.4.0 | retest, then the 0.5.0 file |
| reports-sanitizer-plugin | vendored with UPSTREAM.json | move the pin to 0.5.0 |
| one private plugin | vendored with UPSTREAM.json | ask whether it is still in use; if so move the pin |
| github_downloader | pinned checksum in its secret gate | move the pin to 0.5.0 |
| ai-maestro-janitor | own copy in hooks/secret-shield, no UPSTREAM.json | replace it by a pinned release (its card RYFF7ZZR) |
| llm-externalizer-plugin | own patterns in scripts/llm-ext/src/secret-patterns.ts and classifiers/l2 | replace by the library |
| ai-maestro-maintainer-agent | own scripts/redact.py | call the bridge file |
| mods-expert-developer-plugin | own hooks/debug-log/redact.ts, and an example mod | replace by the library |
| ghe-marketplace | own patterns in the ghe plugin (auto_transcribe.py, transcription_worker.py) | call the bridge file, if the plugin is still maintained |

Not in the list on purpose: code that only detects secrets in a review or validates a plugin (claude-plugins-validation, the CPV copies in other plugins, the sentinel rules of the maintainer agent). It reports findings and hides nothing. Ask the janitor and the CPV maintainers whether that is meant too.

## Order

1. 0.5.0 is released (TRDD-ZY42VOQ1 and the retests of the janitor and jev-auto-allow).
2. The janitor moves first, because its copy is the oldest and has rules of its own to compare.
3. The others move one by one, each by its own maintainer session. This project does not edit their repositories: it opens an issue with the exact steps, answers questions and fixes what they find.

## Done when

Each row is moved and released, or the owner has said that it stays out.

## Approval log

- 2026-12-23T18:02:22+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Progress

2026-12-23: the janitor agreed to the order and says its owner order of 2026-12-18 covers it. Comparison of its copy at HEAD b2c37797b with 8de0784: all 16 exports it uses exist here except openKeyChars; its only pass that this library lacked is redactCallValues (janitor#443, released in its 3.13.3). Both ported with their tests. Still open on its side: comparison of the tests, answers of the owner on issues 16 and 17 and on vendored against run-time install.
2027-01-02: told of 0.4.3 by an issue in their repository: ai-maestro-janitor #478, reports-sanitizer-plugin #24, jev-auto-allow #136, github_downloader #7. llm-externalizer knows from #41 here. The private one was not told.
