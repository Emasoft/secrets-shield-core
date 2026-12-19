---
trdd-id: TM1YY5VW
title: Release decision for v0.4.0 waits on the owner
column: human_review
status: tasked
created: 2026-12-19T02:38:23+0100
updated: 2026-12-19T09:49:58+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: audit
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-19T02:38:23+0100
---

# Release decision for v0.4.0 waits on the owner

## Approval log

- 2026-12-19T02:38:23+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Owner decisions

Publish: push v050 to Emasoft/secrets-shield-core, tag v0.4.0, public release, after a full test run that passes. Name the commit when approving. Nothing is published.
Ships with it: after a colour code, password= values, URL passwords and bearer values stay visible through redact; a token after a written u0026 or a form feed stays visible; on op jsonl a token split by a BEL-ended link code keeps its tail visible (probed with a fake token, jev-auto-allow reported it, its strip-and-rerun workaround misses it too); other misses in KNOWN-MISSES.md stay and the list may be incomplete; design cards and history become public; README compatibility promise is broken; parts of the docs are unverified; main-checkout uncommitted edits are left out and never compared; issues 7, 16 and 17 stay open. Code candidate: a0a0f20 or a later docs-only commit on v050.
jev-auto-allow installs the latest GitHub release with no pin, so a normal release reaches its users without their choosing. It asks for a pre-release to test from GitHub. Recommended: publish as a pre-release first.
Questions: issue 17 (leave a more-than-half-masked token alone, which needs a code change, or always hide its beginning; both versions came via the janitor); CX4BL2Q0 (may JSON-lines callers pick extra passes, secrets always hidden); C5VCXD6H (keep hiding after an empty bearer or unclosed key header; stopping could show part of a key); issue 16; which project installs.
jev-auto-allow reports: on its tool-output path, any change without a new JANITOR-REDACTED mark makes it pass the whole output unredacted. CORRECTION 2026-12-19: an earlier line here said its call only makes marked changes. That is false. The home pass rewrites home paths even with empty homes and writes no mark (probed: redactHome on a made-up Unix home path, empty homes, kind home-path). So on its side an output holding a home path can be passed on unredacted, secrets included. core/home.ts has no diff since v0.3.0; the v0.3.0 bridge was not run. It also reports its 0.3.6 strips terminal codes and reruns jsonl, that v0.3.0 leaks after colour and other terminal codes, and that the workaround covering password, URL and bearer gaps rests on one unsaved local run.
History: diffs and commit messages of v0.3.0..v050 were searched for the private home and volume paths, no hits. History was never secret-scanned; do that before any push. Issue 16 question: may numbers and drawn-line characters that the assignment rule hides stay readable (card PINs would show again), or stay hidden.

## Corrections

Replaces earlier lines. A BEL-ended link code inside a token leaves the whole token visible. By jev-auto-allow reading its code, a home path plus a marked secret is still redacted. Commit to approve is 21cdc26. The full test suite has not run on it.
Superseded in Owner decisions: keeps its tail visible (the whole token stays); secrets included (my inference, wrong when a secret is also marked); a0a0f20 (offer the tip holding this note). The strip-and-rerun miss is the peer report, never run here.
By the peer report: results over 1048576 characters, a library timeout, error or non-JSON reply, and a change to a binary field also stay unredacted. It says it is fixing its own strip step for the link case.
21cdc26 is superseded. The commit to approve is c86c453, which holds the code and the link-code known-miss entry. That entry lacks a Test line, so the janitor name checker would reject it.
- Commit to approve is now fcf8523, not c86c453. It adds two README.md fixes; other changes since c86c453 are design cards. Full suite not run on it. Before release, re-measure or remove the README timing figures (no source found in searches of core/ and docs/).
- docs/API.md:46 also states the two timing ratios and calls them measured: re-measure or remove there too. Only the fcf8523 line above names the commit to approve; earlier hashes on this card are old.
- Commit to approve is now ad7ecf6 (adds vendoring options to docs/API.md); this replaces the fcf8523 line. Full suite not run on it.
- The timing figures do have a source: commits e7507bc and 1dafbea record single runs on a loaded host. The notes above asking to re-measure or remove them are withdrawn; they stay noisy single-run figures.
- Limit of the line above: e7507bc and 1dafbea messages hold the two ratios only, not 1.8 s and 0.42 s, which entered README.md in e7507bc with no raw output located.
- Re-measure or remove still applies to the two times, 1.8 s and 0.42 s, in README.md before release; it is withdrawn only for the two ratios.
- Commit to approve is now 9fb0f3c (two sentences corrected in docs/API.md); this replaces the ad7ecf6 line. Full suite not run. The two times in README.md still need re-measuring or removing first.
- The two times are removed from README.md (a924c60), so no timing work remains before release. Commit to approve is now a924c60, replacing the 9fb0f3c line. Full suite not run.
- Commit to approve is now 70c7e0b (docs/API.md bound sentence), replacing a924c60; full suite not run. 'No timing work remains' covered only README figures: timing tests failed before, unexplained (3NELS1QH). The removed times fit the 4.3 run recorded in 1dafbea.
- Commit to approve is now cb9e166 (three docs/API.md sentences), replacing 70c7e0b; full suite not run. No check of docs/API.md export text is running now.
- Commit to approve is now 1320d58 (sweepPlan sentence in docs/API.md), replacing cb9e166; full suite not run. The WRITE_SKIP_REASONS order sentence is not verified by the main agent.
- jev-auto-allow conditions: pre-release only, never promoted to a normal release on its reply alone; it cannot test a build yet; release assets must include redact_bridge.mjs and its .sha256.
- Release is also held by consumer confirmation of the output changes already in 1320d58 (cards 3NELS1QH, AHKVGOA6, EIQVEAD9, OMD9D9I5 and earlier changes since v0.3.0). Both consumers were sent the list on 2026-12-19; no answer yet.
- Janitor, 2026-12-19: no objection to the changes since v0.3.0 or the link/colour plan, if the false positives stay owed, escapes do not newly hide a key cut over half, default jsonl output loses nothing, and the plan hides the union of both readings. Its tests need adapting at adoption; export list also needs withhold.
- jev-auto-allow objects to the returning false positives of issues 14, 15 and 12 (a library hit blocks its auto-allow): keep the exemptions or let the owner decide. No objection to changes 2 to 6. The owner earlier ruled to hide all the janitor hides; the janitor adds: no masked value or ordinary text newly hidden, no code read by it.
- Owner, 2026-12-19 (verbatim): "ask the opinion of the advisor. ask the opinion of the janitor. if there are other questions, decide by yourself." This releases the terminal-code fix and the other open decisions to the main agent. It names no commit: publishing still needs the owner's yes naming one.
- DECISION (main agent, owner released it, advisor and janitor asked 2026-12-19). Issue 14 and 12 false-positive exemptions: keep them, narrow as the janitor asks (12: whole value is the bracketed marker, a marker plus more text stays hidden; 14: only an unquoted identifier value in a source-language file, never quoted literals, .env or YAML). Issue 15 template exemption: stays hidden until the janitor owner says yes. jev-auto-allow wanted all three kept. Each exemption needs a test that it cannot hide a real value. Not yet implemented. Pre-release first, both bridge assets. Publishing still needs the owner's yes naming a commit.
- DECISIONS for the other open questions (main agent, owner released them 2026-12-19, all keep current behaviour so nothing hidden today becomes visible): issue 17 keep hiding the beginning of a more-than-half-masked token; CX4BL2Q0 yes, JSON-lines callers may pick extra passes, secrets always hidden, default output unchanged; C5VCXD6H keep hiding after an empty bearer or unclosed key header; issue 16 numbers and drawn-line characters the assignment rule hides stay hidden; install: consumers download the release assets, no vendoring, unpinned installers get a normal release only after the pre-release test.
- RETRACTED (see the next line; the list that follows is mostly wrong) Owner's uncommitted files hold content v050 lacks (read 2026-12-19, not merged): a mid-line secret-name assignment pass (TRDD-0UVFDPQP, core issue 7, janitor issue 383: redactInlineAssignments, INLINE_NAME_VALUE), an escape pair counts as one character of a quoted value (core issue 3), SSHPASS and REDISCLI_AUTH as secret names, an exported mapStrings and a key-aware string walk, and new KNOWN-MISSES entries and tests for them. The rest of the diff is older forms of lines v050 rewrote. Retracted: the candidate does not lack it, see the correction line below.
- Correction 2026-12-19, checked symbol by symbol in both core/patterns.ts files: v050 already holds redactInlineAssignments, INLINE_NAME_VALUE, SSHPASS and REDISCLI_AUTH, and has a newer mapStrings (with a key argument). The one item found only in the owner's file is the looksSecret change that counts an escape pair as one character of a quoted value (core issue 3). The earlier claim came from a partial extract of the diff's added lines and was wrong. Open question for the owner: bring that one change onto v050.
- DECISION 2026-12-19 on the owner's uncommitted looksSecret change (core issue 3): hunk list of the diff read (41 hunks; most are older forms of code v050 rewrote). The change is the exemption that b5e8f03 removed under the owner's ruling to hide all the janitor hides, with 11, 12, 14 and 15. It is not copied. Plan: keep 3, 11 and 15 hidden as v050 has them; reinstate narrowed exemptions for 12 and 14 only after tests show they cannot hide a real value and the issue-14 file-type condition is shown buildable (redact takes text, no path; if unbuildable, 14 stays hidden). This reverses part of the owner's AskUserQuestion ruling, which I read as covered by 'decide by yourself'; jev-auto-allow wants all of 11 to 15 kept and the janitor asked for 12 and 14 narrowed. Not built; owner may overrule.
- STATUS CHANGE 2026-12-19: the two DECISION lines above about issues 12, 14 and 3, 11, 15 are PROPOSALS until the owner has seen them. They reverse part of the owner's AskUserQuestion ruling 'Hide all the janitor hides'; the janitor read only issue bodies, jev-auto-allow wanted 11 to 15 kept, and no consumer confirmed the exact form. Uncommitted in the v050 worktree: PLACEHOLDER gains the bracketed [redacted] and isConstantReference is back (core/patterns.ts), core/tests/redacted-placeholder.test.ts restored. Not applied: the issue 14 test edit in reference-and-template.test.ts (4 pass, 1 fail on the stale pin, by the worker's run) and two docs/API.md bullets. An adversarial review advises not committing this state: complete it with a negative test for the issue 14 shape in other file kinds, or revert the two code edits. The terminal-code fix does not depend on it.
