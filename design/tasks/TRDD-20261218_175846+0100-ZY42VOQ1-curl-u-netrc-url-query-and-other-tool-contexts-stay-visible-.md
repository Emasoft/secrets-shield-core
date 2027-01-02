---
trdd-id: ZY42VOQ1
title: curl -u, netrc, URL query and other tool contexts stay visible (issue 7 step 3)
column: todo
status: tasked
created: 2026-12-18T17:58:46+0100
updated: 2026-12-18T21:52:32+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T17:58:46+0100
---

# curl -u, netrc, URL query and other tool contexts stay visible (issue 7 step 3)

The janitor session decided these on issue 7 and they are not written: URL query parameters, netrc password lines, config set of a secret name, sshpass -p, docker login -p, curl -u and --user, openssl -k -K -pass, and mysql -p glued. Probed 2026-12-18: curl -u stays visible through redact on v030-release and v050. The other shapes were not probed in this pass. A fix changes output, so it needs each consumer confirmation.

## Approval log

- 2026-12-18T17:58:46+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Probe

2026-12-18 on v050: all eight remaining shapes stay visible through redact; pinned by the tool-contexts known-defect test and listed in KNOWN-MISSES.md.
