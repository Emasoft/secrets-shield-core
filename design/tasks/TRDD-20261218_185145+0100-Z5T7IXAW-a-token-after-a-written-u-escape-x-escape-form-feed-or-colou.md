---
trdd-id: Z5T7IXAW
title: A token after a written u-escape, x-escape, form feed or colour code stays visible
column: todo
status: tasked
created: 2026-12-18T18:51:45+0100
updated: 2026-12-19T10:11:44+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T18:51:45+0100
---

# A token after a written u-escape, x-escape, form feed or colour code stays visible

Probed 2026-12-18 on v050 with a fake GitHub token: redact shows it right after a written u0026, u003d, u001b colour code, x1b colour code or backslash-f. The escape run of TRDD-3NELS1QH reads only backslash-n, r, t and percent escapes. Done when these forms are hidden and the known-defect test is turned into a passing one.

## Approval log

- 2026-12-18T18:51:45+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Probe 2026-12-19

A real escape byte too: a made-up GitHub token right after ESC[31m or ESC[0m stays visible through redact, redactText and redactJsonLine on v050; redactAnsi hides it. The janitor reports the same on the released v0.3.0 bridge (issue 9 on Emasoft/jev-auto-allow).
Janitor position, not a release confirmation: hide a complete key that follows an escape sequence, provided nothing hidden today becomes visible and no masked value or ordinary text is newly hidden. Its correction: the live Bash path did hide the token; only the bridge called directly is shown to miss it.
Janitor, later: it withdraws that the live path hid the token. A single coloured copy of a new made-up value reached the model unredacted and is stored raw, so op jsonl leaks in live use (its report, not verified here).
Probed on v050: the colour-code leak also shows through redactDeep, redactBlocks and redactAll, and redactAnsi shows the token in a serialized JSON line, so it is no workaround there. The consumer report is issue 9 on Emasoft/jev-auto-allow.
Wider than tokens: on v050 a colour code also leaves an assignment value and a URL password visible through redact (pinned in known-misses.test.ts). A fix limited to the token rules would not cover them. A Bearer value after a colour code was hidden.
Fixed on v050 for tokens after a colour code. Still open: assignment values and URL passwords after a colour code, and tokens after written u0026 or form feed. Five test files: 922 pass, 1 timing test failed there and passed alone. Full suite not rerun.
Also visible after a colour code: a bearer value (code between Bearer and the value) and a token followed by an erase code as grep --color prints. Janitor position, not a release confirmation: assignment values and URL passwords after a colour code are leaks too, on serialized and raw text, to be hidden with nothing hidden today becoming visible and no masked value or ordinary text newly hidden.
Janitor position, not a release confirmation: a token followed by an erase code (grep --color) is a leak too, on serialized and raw text. redactAnsi hides the raw-text case (pinned). The combined fix for colour and erase codes is proposed, not written: it changes the central redaction path and needs a position mapping that lives in ansi.ts, which imports patterns.ts.
A token after an erase code is now hidden (grep --color). Bridge op jsonl hid a token after a plain colour code in a probe before this change. Still open: assignment, URL and bearer values next to colour codes.

## Link and colour code plan

Defect: a token split by a BEL-ended link code stays whole in redactJsonLine (probe with one-piece control hidden). Its KNOWN-MISSES entry has no Test line yet, which the janitor name checker rejects.
Plan, awaiting owner: move code stripping and the mark text to modules that do not import patterns.ts; run secret rules on a code-free copy; mark new spans in the original, keeping inner codes. Tests: every input escape survives, written forms such as backslash-u001b covered, fragments that form a secret only when codes are removed, the four shown-colour checks, a link split. README needs consumer confirmation.
Also required: an already masked value is not masked again; text without codes gives identical output. Expected results: a link-split token is hidden; fragments that only join when a cursor move is removed stay unchanged.
- Consumer jev-auto-allow, 2026-12-19: no objection to hiding the link-split token and the values after a colour code. It uses bridge op jsonl; a changed result needs a new mark, same JSON shape, empty strings stay empty; pre-release wanted first. Janitor answered below.
- Janitor, 2026-12-19: accepts the change. Nothing hidden today may become visible (sole exception values cut over 50% in named known-length formats); masked values and ordinary text must not become newly hidden. It imports no export yet. Its other adoption checks on serialized lines: written u0026 or form feed, colon colour codes, ESC ( B, bare ESC, coloured key, YAML value after a code.
- DECISION 2026-12-19: implement on local v050. Build as add-only: existing readings run unchanged, a code-free reading only adds marks; text without codes gives identical output. Strip only colour, erase and link codes; cursor moves stay a documented miss. Janitor shapes to test through bridge op jsonl on serialized lines, made-up values: u0026, form feed, bare ESC, ESC ( B, colon forms, bearer, assignment, URL password, YAML, coloured key, erase code, link-split token. Before editing core/patterns.ts, read the lines that exist only in the main checkout.
- Locate report 2026-12-19 (reports_dev/cheap-worker/20261219_095736+0100-codes-locate.md, by a worker, not re-read in code by me): redact() runs the token rules inside redactInto (patterns.ts ~891-914), which ends in applyAfterEscapes (~921, WRITTEN_ESCAPE ~919). That pass already covers colour (m) and erase (K) codes, real or written, for token rules that start with a word boundary or lookbehind. A BEL-ended link code is read nowhere in patterns.ts. The escape regex SEQUENCE lives only in ansi.ts (L16-24), which imports patterns.ts, so a shared regex needs a new file with no imports (core/marker.ts and core/rules/rule.ts have none but do not fit). Pinned leaks: one test, known-misses.test.ts:378-411. Open design point: redactInto returns text, not spans, so marking spans of a code-free copy back in the original needs a position map; this is the hard part and is not designed yet. Line numbers shift with the uncommitted exemption edits.
- DESIGN 2026-12-19 (main agent, proposal, not built; answers the position-map gap). Add-only by construction: step 1 run the existing redact() on the original unchanged. Step 2, only when the step-1 output holds a terminal code (colour, erase or link; a cheap includes() test on ESC and the written forms, so text without codes returns step 1 untouched): build clean = step-1 output with those codes removed, and at[i] = index of clean[i] in the step-1 output. Step 3 run redactInto on clean. If clean is unchanged, return step 1. Else read the marked spans out of the result: split the result on marks; the literal pieces between marks occur in clean in order, so each gap between consecutive pieces is one hidden span [s,e) of clean. Step 4 map each span to the step-1 output as [at[s], at[e-1]+1), replace that range with the mark, and re-append the codes that lay inside it so nothing is removed from the input. Marks already present are never matched again, which gives 'a masked value is not masked again', and every character hidden in step 1 stays hidden, which gives 'nothing hidden today becomes visible'. New module with no imports holds the escape regex and the strip-with-map function (core/escape.ts); patterns.ts gets one call at the end of redact(). Strip only colour (CSI ... m), erase (CSI ... K) and OSC link codes ended by BEL, ST or ESC backslash; cursor moves stay in place and stay a documented miss. Open risks: hit counts must add the new marks once; spans that cross a kept code need a test; the mark of the new pass must carry the kind the rule gave (read from the mark text). Tests to write first: the janitor shapes through bridge op jsonl on serialized lines (u0026, form feed, bare ESC, ESC ( B, colon forms, bearer, assignment, URL password, YAML, coloured key, erase code, link-split token), each with a made-up value, plus: no codes gives identical output, every input escape survives, a masked value is not masked twice, empty strings stay empty.
- DESIGN CORRECTIONS 2026-12-19 after review: (1) tell old marks from new: before step 3 replace every mark already in the text by a private-use sentinel, restore them after step 4, so a gap read from the result is always a new hidden span. (2) found map and hideKnown: run the second pass with the same found map as step 1, then hideKnown on the step-4 text, so other copies of a newly found value are hidden too. (3) 'nothing hidden today becomes visible' holds only if (1) is built; 'no masked value or ordinary text newly hidden' is untested. (4) The no-codes test must assert fixed expected strings, not compare redact() with itself. (5) The hook is one call in core/patterns.ts, so the fix cannot be committed until the uncommitted exemption edits in that file are committed or reverted. (6) redact() and hideKnown were not read by me; read them before building.
