---
trdd-id: PJ5HZQ8W
title: Assignments, URLs and tool passwords right after a cursor or mode code stay visible through redact
column: refused
status: proposed
created: 2026-12-23T06:32:31+0100
updated: 2026-12-23T23:25:38+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: user
assignee: main-agent@secrets-shield-core
approved: false
---

# Assignments, URLs and tool passwords right after a cursor or mode code stay visible through redact

## Approval log
- 2026-12-23: proposed by main-agent@secrets-shield-core. Found while the source written between the reports of 2026-12-18 and v0.4.0 was read; v0.4.0 and v0.5.0 are the same. A program that clears the screen or shows the cursor right before it prints password=<v> or a URL with a password leaves the value visible through redact, redactText, redactDeep and redactJsonLine (redactAnsi hides it). The limit is the agreed scope of TERMINAL_CODE for v0.4.0: only colour, erase and link codes are read through. Two parts, to be decided apart: codes that do not move the cursor (modes, character sets, ESC 7, ESC =) could be taken out like a colour code; a cursor move and a clear should end the text before them, not join it to the text after. It hides more, so the owner decides; both consumers have to agree. Not for 0.5.0.
- 2026-12-23: checked on v0.4.0, rc5 and rc6: when an unquoted value ends at a link code, all three hide the ESC byte with the value and leave the rest of the code as text (]8;;http://h and BEL). No part of the value shows. Old behaviour, cosmetic, so rc6 stays as it is while the consumers test it; to be fixed after 0.5.0 with TRDD-PJ5HZQ8W. The lines of the ordinary-text test that were not classified: each one read is a value behind the name of a secret, or a URL password, with words glued to it by codes, which are hidden with it.
- 2026-12-23, correction to the last entry: it was wrong that only words glued to a hidden value are hidden with it. rc6 also hides separate values that rc5 left: a value behind the name of a secret, an option, a credential header or in a URL when a code stands before that name, and other copies of such a value. Over 656,513 random ordinary lines redact hides more than rc5 in 1,592; 74 that a script did not sort were read, and all fit. The leftover link code has its own card, V6AGQ5DC.
- 2026-12-23, correction to the last entry: it was not true that all 74 unsorted lines were read (a second run had printed 42), and the script counted any text ending in a colon as a name. A new test replaces both. Over 500,000 random ordinary lines rc6 hides characters that rc5 leaves in 1,182, and rc5 itself hides each of these characters when some codes of the line are read as a space or as nothing. 23 further lines could not be compared character by character: 16 were explained by a second check, 7 were read whole and show the same.
- 2026-12-23T23:25:38+0100 — REFUSED by main-agent@secrets-shield-core (min-approval-requirement: user). offered to the owner on 2026-12-23 and not chosen.

## Owner answer

2026-12-23 (AskUserQuestion, several answers possible, which new hiding rules may I add for 0.6.0): the owner chose only 'Keys glued together'. This rule was offered in the same question and not chosen, so it is not built. The limit stays documented in KNOWN-MISSES.md.
