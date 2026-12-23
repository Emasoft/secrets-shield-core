---
trdd-id: TAZDN7T1
title: Glued provider keys and a digit-free bearer in escaped JSON stay visible
column: testing
status: tasked
created: 2026-12-18T16:54:28+0100
updated: 2026-12-23T23:34:37+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-18T16:54:28+0100
---

# Glued provider keys and a digit-free bearer in escaped JSON stay visible

Probed 2026-12-18 with fake values on v030-release. An sk- or hf_ key glued to a letter or underscore stays visible through redact, redactJsonLine, redactAll and redactAnsi. A digit-free bearer in escaped JSON stays visible through redact, redactAll and redactAnsi. Done when each shape is hidden, a test pins it, and each consumer has confirmed the output change.

## Approval log

- 2026-12-18T16:54:28+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-22: the part of a provider key that touches a run of 3 or more x or X is fixed (applyBesideMasks in core/patterns.ts, core/tests/glued-keys.test.ts), on the janitor's rc3 finding. Keys glued to other letters or an underscore, the digit-free bearer and two glued github tokens stay open.
- 2026-12-22: f1aad87 still left a fixed-length key (AWS, Google, npm, SendGrid) visible when it ends in an x of its own and an x run follows. Copies of those rules now end before a run too; 3024 combinations of key, ending, run and side are hidden.
- OWNER ANSWER 2026-12-22 (AskUserQuestion): 'Accept the rule (Recommended)'. A complete provider key that touches a run of 3 or more x or X is hidden without a name, from 0.5.0.
- 2026-12-22: the copies of the fixed-length rules took a placeholder (npm_ and 40 X) for a key with a run behind it, the one false hit on 335 MB of real files. A body that starts with 12 or more x or X is left by them now; the older rules keep their decisions on such tokens.
- 2026-12-22: the search beside runs of x went over the whole text about three times more as soon as it held one xxx; a 16 MB file of code took 49.6 s of CPU against 19.6 s with v0.4.0 and ran into the time limit of the scanner, so it was not scanned. Only the piece around each run is read now: 21.6 s. Compared with ad4df9d on random texts the output is the same (37871 texts after one lost form, a run glued to the name aws_secret_access_key, was found by that comparison and fixed).
- 2026-12-22: c3b2c5a lost one more form that ad4df9d hides, a run glued to Authorization: Basic <v>. The piece around a run now takes the value behind any name. 97485 random texts with three new seeds, these forms included, give the same output as ad4df9d. The cost of text full of x stays: 1 MB of x 9 times v0.4.0, of words such as placeholder_xxxx_value 5 times.
- 2026-12-23T23:34:37+0100 — column → testing by main-agent@secrets-shield-core. built, waits for 0.6.0

## Probed shapes

redactDeep also leaves a glued sk- key visible (probed 2026-12-18 on v050). redactJsonLine also leaves the digit-free bearer visible when text comes before the JSON. An sk- key that follows a secret name is hidden. Done when covers the prefixed line too.

## Janitor suite

2026-12-23: its test 'two tokens glued after an escaped tab in a JSON line are hidden as before' fails on this library: <t>;TAB<t><t> with GitHub tokens through redactText shows the two glued ones, in v0.4.0 too. The copy of the janitor hides them there because it finds copies of the first value. To be fixed with this card, before the janitor switches.

## Glued keys

2026-12-23, branch next: provider keys with nothing between them are hidden, each with its own marker (hideGluedKeys). 4,320 cases of 12 kinds of key in pairs and threes: a piece of 12 characters showed in 2,280 before and in none now, none got worse; the test of the janitor passes. Still open on this card: a key glued to an ordinary letter or an underscore (x_sk-..., needs the owner, it would hide words such as risk- and disk-), and the digit-free bearer in escaped JSON.

## Owner answer

2026-12-23 (AskUserQuestion, which new hiding rules may I add for 0.6.0): 'Keys glued together'. The rule may ship in 0.6.0 after the consumers have tested it.

## Closed

2026-12-23: keys glued together are done on branch next. The other two forms of this card, a key behind an ordinary letter and a digit-free Bearer in escaped JSON, stay as entries in KNOWN-MISSES.md. Waits for the release of 0.6.0.
