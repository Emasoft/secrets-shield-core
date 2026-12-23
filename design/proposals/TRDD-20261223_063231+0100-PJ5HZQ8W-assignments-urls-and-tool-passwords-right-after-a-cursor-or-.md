---
trdd-id: PJ5HZQ8W
title: Assignments, URLs and tool passwords right after a cursor or mode code stay visible through redact
column: proposal
status: proposed
created: 2026-12-23T06:32:31+0100
updated: 2026-12-23T12:06:45+0100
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
