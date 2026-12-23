---
trdd-id: JUCQD6QL
title: Finish the behaviour audit of the source files that have no report
column: complete
status: archived
created: 2026-12-18T12:25:57+0100
updated: 2026-12-23T11:22:21+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: audit
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T12:25:57+0100
---

# Finish the behaviour audit of the source files that have no report

Only 4 of 27 source files under core and scan have an audit report (core/rows.ts, core/rules/ai.ts, core/rules/key-material.ts, core/redact_bridge.ts). The other 23, core/patterns.ts among them, have none. The free model pool of llm-ext was not working on the last retry. No retry is scheduled.

## Approval log

- 2026-12-18T12:25:57+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23: audited by reading: scan/release.ts, the restore code it uses, scan/vault.ts. Probed with a test vault: a root in another letter case or Unicode form (fine, the real path is used), an origin file that became binary or a symlink after the redaction (DEFECT, fixed): the walk skips such a file as harmless, so with a copy elsewhere the vault row was deleted while the origin still held its marker, and the value could not be put back there. Found in 0.5.0-rc5, new code of 0.5.0. Seen and left: a run killed in the middle with a root that does not hold the origin leaves the release of the origin on record; a marker in another binary file is not looked for (documented). Not audited yet: scan/worker.ts and scan/scan.ts since 2026-12-19, core/shell-words.ts, core/tool-commands.ts, core/tool-contexts.ts, and core/patterns.ts since 2026-12-18.
- 2026-12-23, correction to the entry above: when it was written, the middle of scan/release.ts and the first 150 lines of scan/vault.ts had not been read (a tool cut the output). They are read now, no defect found. Open points of release.ts, no fix planned yet: a run killed in the middle with a root that does not cover the origin leaves the origin on record as released, so the next scan --redact leaves the value readable there; a copy of the marker in another file that is binary now is not seen, so the row can go while that copy still holds the marker; an empty root argument means the current folder. The symlink case was seen in rc5 with a probe (row deleted, marker left).
- 2026-12-23: scan/worker.ts and scan/scan.ts read whole, no defect found. Two of the open points of scan/release.ts are fixed: with a root that does not cover the origin, the origin is never put on record (before, a run killed in the middle left it there), and an empty root argument is a usage error. The check that the vault can record a release needs a real write statement: SQLite starts an empty transaction on a read-only file without an error, so the first version of this fix let a copy be written before the run failed; a test found it. Still open: a copy of the marker in another file that is binary now is not seen. Not audited yet: core/shell-words.ts, core/tool-commands.ts, core/tool-contexts.ts, and core/patterns.ts since 2026-12-18.
- 2026-12-23, corrections: the entry above said that worker.ts and scan.ts were read whole; the first 26 and 60 lines were read only now, and so was scan/redact.ts. DEFECT, fixed, in v0.4.0 too: an empty path argument of scan.ts --redact and restore.ts meant the current folder, so an unset shell variable could rewrite files there. The open jsonl.ts report of 2026-12-18 is checked: no defect (a line with a carriage return at its end parses as JSON, measured; the other two points cannot be reached). Open under scan/: release.ts does not see a copy of the marker in another file that is binary now; when the vault fails after files were restored, their copies have no release on record, so the next --redact hides them again (the row is kept). Of the 60 findings probed on 2026-12-18, 13 were never checked. Not audited: core/shell-words.ts, core/tool-commands.ts, core/tool-contexts.ts, core/patterns.ts since 2026-12-18.
- 2026-12-23: the empty path fault is issue 20 of the repository, with a warning on the pages of v0.4.0 and v0.5.0-rc5; confirmed by a run on v0.4.0. tools/vendor_into.py took an empty --into as the current folder too and refuses it now. Reasons for the two other points of the old jsonl.ts report: encodedOffsets returns null for a content that ends in a lone backslash, and only a line that parsed reaches it; no code of this repository uses the nonce of jsonlHits together with one of planJsonl. scan/fileset.ts, scan/writeguard.ts and scan/jsonl.ts have no commit since 2026-12-19, scan/version.ts only the number.
- 2026-12-23: core/tool-contexts.ts, core/tool-commands.ts and core/shell-words.ts read whole. Two misses found, both visible in v0.4.0 too, not fixed yet: (1) docker with a global option that takes no value before the subcommand (docker -D login -p <v>, also --debug, --tls, --tlsverify): takesValue in tool-commands.ts reads the word login as the value of the option; (2) curl with a short flag before u that CURL_USER does not list although it takes no value (a, B, j, l, M, n, p, q, R, Z, 0 to 3, for example curl -nu user:<v>). Decision (agent): collect the findings of the core audit and decide once on an rc6, because each change of core/ gives the bridge a new checksum. Still to audit: core/patterns.ts since 2026-12-18.
- 2026-12-23: both misses are fixed, and there will be an rc6 (both sessions told not to start on rc5). docker: only the options that take a value do so (--config, -c, --context, -H, --host, -l, --log-level, --tlscacert, --tlscert, --tlskey). curl: every short flag without a value may stand before u. A strong password after --password was hidden before by its name in both versions. Left: openssl -v enc -k <v> stays visible; openssl takes no option there, so it is no valid command.
- 2026-12-23: every change of core/ since v0.4.0 is read (patterns.ts, known.ts, pipeline.ts, redact_bridge.ts, unlabeled.ts, git-hash.ts and the three readers; ansi.ts, cards.ts and escape.ts have none). No defect beyond the two misses above. With that, every source file is either audited in 2026-12-18 and unchanged, or read now. Open: the two points of release.ts and the 13 old probe findings that were never checked.
- 2026-12-23: the 13 findings of 2026-12-18 that were never checked are checked, no defect. By reading: 8 (a call without a body is a type error), 22 (a read error makes the run incomplete, exit 3), 23 (the loop ends at the root), 27 (the file is reported as changed and not written; release.ts keeps the row), 34 (no limit by design), 36 (a line that stops being JSON is answered with a fixed error text), 53 (line numbers of the report only), 54 (a vault failure in the middle ends the run with exit 2; no findings file, files already written keep their markers and their rows), 55 (its findings count, so the exit is 1; a file with home paths only can exit 0, a home path is no secret), 56 and 58 (a reply lost to the timer or to a crash after the write is counted as a timeout or crash, so the run is incomplete although the file is redacted). By measurement: 28 (25,000 to 200,000 markers, CPU time grows in proportion, 1.1 s for 200,000, content right), 60 (the pattern reads the two-line form of a home folder with a space, checked on made-up text).
- 2026-12-23: accepted as limits, both on the safe side or documented: release.ts does not look for a copy of the marker in another file that is binary now (docs/API.md says so); when the vault fails after files were restored, their copies have no release on record, so the next --redact hides them again and the row is kept. tools/vendor_into.py checks its arguments before any git call and its guard for uncommitted files has a test (f42a6fa). Nothing is open: the audit is complete.
- 2026-12-23, correction of the two entries above: 'nothing is open, the audit is complete' was wrong when it was written. The source written between the reports of 2026-12-18 and v0.4.0 had no audit: core/escape.ts, the commits of core/patterns.ts from 8fcc22d to fc29698, 6851cd4 and ce3979b in core/ansi.ts, 53bf961 and 1ae1e7d in core/rules/dev-services.ts, and 42e6839 in core/redact_bridge.ts. All of it is read now, with core/ansi.ts and the bridge whole. One defect found, in v0.4.0 too: a provider token right after a cursor move, a clear, a mode switch or a written escape such as backslash-u0022 stayed visible (card Z5T7IXAW, fixed in ea89196). One known limit named more clearly and proposed as PJ5HZQ8W.
- 2026-12-23T11:22:21+0100 — COMPLETE by main-agent@secrets-shield-core. archived as complete (from column todo).

## Retry 2026-12-18

A retry of the folder scan with the free profile is running as background job b1vrey44q over 27 files of v050. It replaces the earlier line saying no retry is scheduled.
The folder retry stopped at its 1200 s command limit with reports for 21 files. Across both runs five files have none, which are core/ansi.ts, core/cards.ts, core/known.ts, core/patterns.ts and scan/jsonl.ts. A file by file run on these five was started the same day. The findings of the existing reports are being checked.

## Audit results 2026-12-18

A worker probed 60 findings from 25 reports and marked 27 confirmed, 20 not reproduced and 13 not checked. It broke its tool rules, so these are leads. Report under reports_dev/cheap-worker, file 20261218_141942+0100-audit-findings.md. Re-checked by the main agent: an AWS secret key assignment right after a literal backslash-n is not hidden. The bridge finding (exit 0 after the reader closes) is inconclusive, because two short lines can both be written before the close. The no-break-space home path finding was not reproduced by the main agent probe, which did not use the report trigger. core/ansi.ts and core/cards.ts timed out at 900 s in the file by file run.
Later the same day core/known.ts also timed out, and scan/jsonl.ts got a report under reports_dev/llm-externalizer/behavior-audit-missing, not yet checked. core/patterns.ts was still running. The AWS backslash-n leak is also in the 0.4.0 release branch.
The file by file run on core/patterns.ts also stopped at its 900 s limit. No report exists for core/ansi.ts, core/cards.ts, core/known.ts or core/patterns.ts.
Cleanup left. Temporary probe folders with fake data are listed in the audit-findings report under reports_dev/cheap-worker, in its Notes. A permission hook blocked their removal, and some folders were not recorded.

## Audit results 2026-12-19

Correction: the line above saying no report exists for ansi, cards, known and patterns is out of date. Reports exist under reports_dev/cheap-worker: 20261218_165640+0100-audit-patterns.md and 20261218_174950+0100-audit-ansi-cards-known.md. Still open: matching their findings to cards or KNOWN-MISSES (including the redactBlocks null crash and the glued-digits card case), the scan/jsonl.ts report not yet checked, and 13 probed findings not checked.
Findings matched: npmrc JSON break (OMD9D9I5), curl -u (KNOWN-MISSES), bare escape N1 (EIQVEAD9), zero-width N2 and object key K1 (known-defect tests). No card: redactBlocks([null]) throws (input outside its declared type); a card number with more digits glued after it stays visible (documented design rule in cards.ts); a 16+ letter value in token=... is hidden (by design). Not audited: swallowedReading in ansi.ts, added after the 174950 report.
Changed after the reports: core/patterns.ts by the escape-run commits 8fcc22d, ae75a56 and bdf6a7e (18:40 to 19:01), after the 16:56 patterns report, so that code is not audited. cards.ts changed in its header comment commits only, by their subjects. known.ts shows no commit since 16:00 on 2026-12-18.

## Acceptance checklist

- [x] Every source file under core and scan has been read since its last change: in a report of 2026-12-18, or in the entries of 2026-12-23.
- [x] The 13 findings that were never checked are checked (entry of 2026-12-23).
- [x] Every defect found is fixed with a test, or named as an accepted limit with its reason.
- [x] The full test suite passes on the last commit that changed core, scan or tools.
