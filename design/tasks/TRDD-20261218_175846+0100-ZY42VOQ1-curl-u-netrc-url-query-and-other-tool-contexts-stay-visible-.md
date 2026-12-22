---
trdd-id: ZY42VOQ1
title: curl -u, netrc, URL query and other tool contexts stay visible (issue 7 step 3)
column: testing
status: tasked
created: 2026-12-18T17:58:46+0100
updated: 2026-12-22T19:48:11+0100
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
- OWNER ANSWER 2026-12-22 (AskUserQuestion): 'All eight (Recommended)'. Build URL query parameters, netrc password lines, config set of a secret name, sshpass -p, docker login -p, curl -u user:value, openssl -k/-K/-pass and glued mysql -p. Each rule applies only to the named tool and hides only the value; tests per rule and a false-hit measurement on real source files before release.
- BUILT 2026-12-22 (commit 6726c55): core/shell-words.ts, core/tool-commands.ts, core/tool-contexts.ts and the pass redactToolContexts in core/patterns.ts. Tests: core/tests/tool-contexts.test.ts (18 pass). The two KNOWN DEFECT pins are removed; the new bound is KNOWN-MISSES tool-argument-list. An inline file-corpus measurement was refused by the permission guard three times; the false-hit comparison is run with scan/scan.ts instead.
- 2026-12-22, review fix (commit 5a5c500): a URL, file or image that ends in a tool name was read as a new command, so curl -s https://host/docker -u admin:<v> stayed visible; pinned by a test. False-hit comparison with scan/scan.ts, v0.4.0 against this branch, on the llm-externalizer project (2391 files, 23 MB, complete): 354 against 357 findings, and the 3 new ones are db_password URL parameters in fixtures that must be hidden, so no false hit there. The same comparison on two other projects did not finish with a usable result (exit code 2, cause not looked into).
- 2026-12-22, later review fixes, each for a command line that left the password visible: e68315d every tool named in a command reads the whole command (a tool name can be a user, a host or a file); bf2100d and 640e3dd a shell group, and a separator or parenthesis inside a word, do not end the command; the commit that adds core/tests/issue-7-table.test.ts takes a value that starts with a hyphen and reads the text a second time with quotes ignored (a quote that never closes). That test runs the 42 rows of issue 7: 34 hidden by default, 7 with the option unlabeled, 1 accepted miss.
- 2026-12-22: false-hit comparison against v0.4.0 on commit cbe34d9, two projects, 19497 files, 270 MB, complete. llm-externalizer 354 and 357 (3 correct). Janitor folder with 6 checkouts of one project, 1898 and 1963: 13 distinct new places, 12 read, of which 7 correct and 4 prose about docker login -p, now left (6611aa0); one transcript corpus line and one design card line were not read; 2 places that were hidden are visible (nosql test fixtures), cause not looked into.
- Correction to the line above: 11 of the 13 new places were read, not 12 (7 correct, 4 prose).
- 2026-12-22 (commit b325b2b): a password quoted on its own (curl -u admin:'v') or in pieces is read through all its pieces. Rescan of one janitor checkout on this commit against v0.4.0 (3033 files, 42 MB, complete): 8 new places in code and tests, of which the 7 read are correct and one is the transcript corpus line; one design card line was not read either; the 4 prose hits are gone. The 2 freed lines hold a value that is more than half mask characters, so they follow the owner's ruling on issue 17.
- 2026-12-22, after b325b2b: whether a quote ends the string around the command is decided by the quotes opened before the command on its line, no longer by the text after the quote. A generator (core/tests/shell-quoting.ts) writes passwords in every way a shell quotes them; its first run found 96 of 6000 visible (escaped blank, escaped quote outside a string, a command after a written line end), now 0 of 446000 over many sequences; in 2 of the last 216000 a closing parenthesis was hidden with the password.
- 2026-12-22 (commits cc65b7a and 939771f, v0.5.0-rc3): commands inside strings are decoded and read on their own, a line end closes the command, and the over-hides the janitor found in rc2 (ports after ssh, find options, plain long options, later lines) are gone. Correction to the entry on the generator: it did not write every way a shell quotes; extended with the dollar quote forms, quotes before the command and nested strings it found 4415 of 12000 and 3128 of 8000 on 228a5f6, and 0 of 102000 on 939771f. rc3 still leaves a password visible after a drive path behind an option inside a string (--output=C:, then a folder that starts with n); fixed after rc3.
- 2026-12-22, after rc3: the leak in rc3 is wider than the entry above says. Inside a string, a password stays visible after any Windows path glued to an option (drive, dot folder, home folder, network name), and after a dot folder or a variable followed by two folders that start with n, also as a separate argument. The list of path spellings is replaced by a rule that reads on at any sign of a path, because three lists in a row each missed one. 6264 generated path commands: 114 visible, all of one documented shape (a quoted folder with a blank that ends in a backslash before its quote).
- Correction to the entry above: the quoted folder that ends in a backslash is covered too, 0 of 6264 generated path commands visible. The one documented path miss is a bare folder such as out\new. The price is over-hiding: a line end written beside one of the path signs does not end the command.
- 2026-12-22, third correction: the statement that a bare folder is the only path miss was untested for a slash, and build/out before a folder that starts with n leaked. The rule is turned around: inside a string a written line end ends the command only after a plain word (letters, digits and a fixed set of prose signs), a URL, 2>&1 or /dev/null. A test tries every printable sign and pins the exact set. The price is more over-hiding on the line after such a word.
- 2026-12-22: the turned-around rule over-hid after a quoted header, the most common curl argument, because a blank and a slash were no plain signs. A quoted argument with a colon and a blank or a JSON key now ends the command, and a quoted blank is plain. Compared with rc3 on the session transcripts of two other projects, no place changed in the files both versions scanned (about 60 MB).
- DECISION 2026-12-22 (agent): the rule for a written line end stays as in d35b0cf. The reader goes on after a word, quoted or not, that holds a sign a path can hold (a path, NAME=value, form data, user@host, @file, a variable, empty braces, a single letter with a colon), and before a word with a file extension or one that ends at an escaped quote. Reason: going on can only hide a harmless value, stopping leaves a password visible. Exception: after a plain word the text is as ambiguous and the reader stops, because otherwise no line end would end a command; out\new and an unquoted C:\Program Files\new are the misses that follow.
- Correction to the entry on the transcripts: that comparison ran on an earlier edit of the rule, and both versions left the scan of one project (perch) incomplete. Repeated on d35b0cf with a longer file limit for the other project (claujev): 106 places with rc3, and the output of rc3 and d35b0cf is the same on all 3817 lines of the four files that had timed out. perch is being repeated.
- 2026-12-22: a written carriage return, tab or colour code right before the written line end made every word look like a path, so Windows logs over-hid on each next line (rc3 did not). They are taken off before the word is judged; pinned by a test. A Windows folder named exactly r or t after a plain word is a miss that follows from it.
- 2026-12-22, janitor findings on rc3 fixed: lost opening quote in the second round of the file redactor (the assignment pass took the quote of an unclosed value into the value), options of find and port mappings in JSON lines, line continuation with a caret or a backtick, !NAME! variables. Documented and not built: a password piped into --password-stdin, quoted values that close on another line, prose about sshpass -p, a later -p after mysql used as a name, JSON inside JSON.

## Probe

2026-12-18 on v050: all eight remaining shapes stay visible through redact; pinned by the tool-contexts known-defect test and listed in KNOWN-MISSES.md.

## Design (proposal, no code until owner approval)

Scope: issue 7 requests 2 and 3. Shapes named on the card: URL query token, netrc password line, config set of a secret name, sshpass -p, docker login -p, curl -u and --user, openssl -k -K -pass, glued mysql -p. NOT on the card and still to be decided by the owner: a leading assignment followed by a command, and quoted name: value in the mid-line pass.
Rule shape: each tool context hides only the value token that follows the flag or key, never the flag itself, and only for the tool named; each is a separate rule with its own known-defect test flipped to a pass test. Output change: values now visible become hidden, so consumers see more redaction. Each consumer must confirm per shape before merge; the janitor has checked none yet. Risk: false hides on non-secret values after -p or -k. The owner decides which of the eight to build.
