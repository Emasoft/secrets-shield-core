---
trdd-id: 4W9L14BF
title: Small faults of redaction left after 0.5.0
column: backburner
status: tasked
created: 2026-12-24T20:12:52+0100
updated: 2027-01-02T14:01:27+0100
current-owner: main-agent@secrets-shield-core
created-by: main-agent@secrets-shield-core
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@secrets-shield-core
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@secrets-shield-core
approval-datetime: 2026-12-24T20:12:52+0100
---

# Small faults of redaction left after 0.5.0

Found by the reviews of 0.5.0-rc8 and by the janitor on 2026-12-24. All of them are in v0.4.0 too, except where noted. None blocks 0.5.0.

1. A copy of a hidden value glued to a second secret: the copy pass runs last, so the second secret is hidden only by a second run.
2. A link code right behind an unquoted value loses its ESC byte, and the rest prints as text. Behind a tool password a colour code can go as well (new in 0.5.0, v0.4.0 has no tool passwords). docs/API.md names both.
3. redactDeep over many strings, each with a terminal code and its own secret: the CPU time grows with strings times values (1,600 strings of 68 characters: 2.9 s, v0.4.0 5.1 s). Done on 2026-12-27: the prepared values grow with their map (3370bcfe on v050), and the time grows with the length.
4. A password behind an expression (password = env.PW || "<v>", password = c ? "<a>" : "<b>") is not hidden by any version. It is secrets-shield-core#26. The rule is new. The main agent put it into 0.6.0 on 2026-12-24 under the owner's order of that day ("fix all issues and complete all TRDDs. decide yourself on the other things"); the owner had chosen only the glued keys for 0.6.0 on 2026-12-23 and can take it out again. Built on the branch next: redactDefaults in core/patterns.ts, with the entry word-behind-an-expression for what it leaves.
5. A copy of a hidden value that starts with b, f, n, r, t or u and stands behind a single backslash takes the backslash with it, also in text that is no JSON (`C:\<v>`).
6. leafStrings follows a document in a string down to JSON_NESTING_DEPTH. Deeper, an unfinished command (mysql -u root -p) still takes the rest of its inner document, as in 0.5.0-rc7 at every depth.
7. Joining two readings of one string (stretchesOf) can break a JSON document inside the string, or leave half of a character, when the search budget is spent and the next text that stays is more than 2,048 characters away. With the real limits: 0 of 150,000 random direct calls; with the window cut to 6 characters: 7,481. Not reached through a public function (24,000 random calls). No test of the repository guards this repair (wholeLength), because hideBoth is not exported; it was checked with scratch scripts.
8. redactJsonLine writes a second mark behind a JSON object that stands after other text in a string, when a tool password in the object holds a quote and a bracket behind a code. The line and the object still parse.
9. redactText takes the end of a string with the password in a document behind other text (run ["docker login -p '...", ...] end), and the inner array is broken. v0.4.0 kept it whole and showed the password.
10. redactText on a line of JSON can count a secret in an open quote once more than redact does on the plain text.
11. A file name cut before its sk- is hidden as an OpenAI key (secrets-shield-core#27). An exemption was built and taken out again: a made-up key of words has the same form.
12. The hit count of redactJsonLine can be too low beside an old mark of the same kind (hideBoth credits the mark twice). Nothing shows, and the count is not zero.
13. A quoted value with whitespace at an end or inside stays visible (secrets-shield-core#29). A rule for the ends was built for 0.6.0 and taken out on 2026-12-25: the text between two strings has blanks at its ends too, and hiding it with the name of the next secret showed that secret. A new rule would have to know which quote opens a string.
14. The rule for the second argument of a call had false hits. The report-sanitizer project saw 96 lines in 2,214 reports, sorted by the first changed value of each line only: 60 with a bare token prefix, 4 with a regular expression, and 32 with a short test value given to a helper that joins strings. Built for the next candidate of 0.5.0: a value that is, whole, a beginning of a token rule of this library (gldt-, AKIA and so on), or an alternation of such beginnings, stays (BARE_PREFIX in core/patterns.ts). Any other short value of capitals and digits is hidden as before. In 786 files of reports and sources with such calls, 187 values became visible, each of them such a beginning. The 32 lines of the helper stay hidden, as an accepted false hit named in docs/API.md: the first text of the helper cannot be told from a name, and a list of setters would show what is given to every function that is not on it. The candidate itself waits for the answers of all three consumers on rc8.
15. An assignment right behind a < or a > stays visible (<password=<v>, <api_token=<v>), in v0.4.1 and 0.5.0. Found on 2026-12-25 while checking secrets-shield-core#30. Built on the branch next for 0.6.0: the two patterns for assignments in the middle of a line take the brackets as a boundary. In 280,515 files of installed packages (1.9 GB) no line changed; a control file with four such lines changed in all four.
16. Findings of the stricter gate of a consumer (CPV 5.39.7, reported by report-sanitizer on 2026-12-25 for v0.4.1), all in shipped files and none of them a fault of redaction: INVISIBLE_TEXT at core/ansi.ts:181 (major), an absolute path in the comment at core/home.ts:11 (major), and nine of oxlint (minor): patterns.ts 719 twice, 721, 756 and 978, ansi.ts 181 and 290 twice, escape.ts 8. The line numbers are those of v0.4.1.
17. JSON that did not stay whole: an item of a list in JSON printed over several lines lost its closing quote ("API_KEY=<v>",), and a string that ends in an empty cookie value or an open curl -b lost the brackets behind it, so redactJsonLine refused the line. All releases up to 0.5.0 have the first, v0.4.0 has both. Repairs inside the rules were built for 0.5.0 on 2026-12-25 (ddf76e97, c6bb3740, 44ee066d, af2de30f) and taken out in bd113ca5, because two independent reads found texts in which they showed a secret: each later pass counts one quote more, and what stood in the signs around a value was no longer hunted for. Built on the branch next on 2026-12-26 in another way: keepDocuments in core/patterns.ts works on the result of a finished pass. It lines the result up with the text and writes the document again with its own signs, so no rule reads another text, and each other character that shows stands in the result of the pass too. Measured on 6,000 made-up documents: 1,831 broken before when printed over several lines and 19 on one line, 0 after. A design that reads the text twice was not needed. An independent read of the first form (d997684b) confirmed on 204,396 documents that nothing but signs shows, and found faults around it, all repaired: the file scanner skipped a file with a hidden number in a document inside a string, the time grew with the square of a run of blanks, a block of more than 600,000 lines made redact throw, and a block behind another document with fewer blanks was not found.
18. A written link that another terminal code breaks off, in a line of JSON: the pattern takes the backslash of the next escape for the end of the link, so redactText gives back a line that does not parse, and a password or token that the link cuts can stay visible (known miss password-behind-a-broken-off-link). Three other forms of the pattern were tried on 2026-12-26 and each showed a secret that this one hides. A repair has to read the text both ways and hide what either finds.
19. Copies that v0.4.0 hid by a sign beside them: a number of 14 digits or more, and, until 2026-12-27, a value of letters only with a stray quote (known miss copies-hunted-with-their-signs). A number behind sshpass -p DB_PASSWORD= in a list stays visible.
20. redactText takes about 8 times as long as 0.5.0-rc8 on a long list of numbers behind the name of a secret (1.1 s for 512,000 characters, in step with the length), and a hit count can be one too high beside a cut secret.
21. JSON inside a JSON string: with mysql -p or curl -u me: before a number and an open password: further left, redact and redactText break the inner document (rc8 and 0.5.0-rc9, not v0.4.0). redactAnsi masks the whole text when it cannot place a secret that written codes cut.
22. Two keys glued together with a colour code in caret notation right in front (^[[0m<key><key>): the second one stays visible, also on the branch next, where hideGluedKeys hides it without the code. v0.4.0 hid it only when the same key stood a third time in the text.
23. The rest of an unquoted value behind a sign (use password=<a>&<b>) stays visible in the middle of a line (secrets-shield-core#38, known miss rest-of-an-unquoted-value-behind-a-sign), as in v0.4.0. Proposal for 0.6.0: read on over & | < > # and a backslash when a letter or a digit follows and the rest does not read as name=value; not over brackets, which close what stands around the value. It is a new hiding rule: count the false hits on the real files of card item 14 first, then the owner decides.
24. The findings of the second run of all reviews on 2027-01-02: reports/workflow-110/20270102_085410+0100-credential-files-and-old-reviews.md. Repair before 0.6.0, because real programs write these forms: an object of name and value with a session cookie through redactDeep (its number 2), a number in a list behind a string that ends in the name of a secret when a blank stands before it (4), a netrc password with a quote inside (5), the copies of a quoted value with a blank in front (6). Record as known misses or leave: 1, 3, 7 to 18, 20, 21. Also there: four kinds of documents that 0.5.0 keeps whole and next does not.




## Approval log

- 2026-12-24T20:12:52+0100 — MANDATE issued by main-agent@secrets-shield-core (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Found on 2027-01-02, when the local work folder was read to its end

25. The home pass takes one slash too many from a Unix file address: `file:///<home>/x` becomes `file://~/x`, so `~` stands where a host stands. A Windows file address keeps its three slashes. Row 50 of reports/reviews/20261218_141942+0100-audit-findings.md says "not reproduced"; on next it does reproduce. The name is hidden, only the form is wrong.
26. redactHome leaves the rest of a Windows account name visible when a sign stands in it that WIN_N (core/home.ts) does not hold: an apostrophe (straight or curly), a comma, a plus, an equals sign, a square bracket or a no-break space, as in `C:\Users\<first>'<last>\x`. Row 51 of the same audit knew the no-break space only. Run with an empty list of homes; a home that the caller passes was not tried. The comment in core/home.ts names other signs as known, not these.
27. The cookie pass hides a placeholder in single braces (`session={sid}` in a Cookie header, as an f-string writes it) as if it were a value. `${SID}` and `<sid>` stay. docs/API.md says that the pass leaves placeholders. A false hit, nothing shows.
28. Names that glue token, secret or pwd to another word (APITOKEN, JWTSECRET, DBPWD) are not read as names of a secret: secrets-shield-core#113.
29. redactAnsi leaves the whole body of a private key visible when a colour code with no end (ESC [, also with a blank or digits behind it, or the 8-bit CSI) stands right before its BEGIN line: SEQUENCE in core/ansi.ts takes the five dashes and the B for the rest of the code. redact hides the same text, and so does redactAnsi behind a whole colour code. The known miss ansi-escape-eats-first-letter names keys of one word, not this. Repair this one first: a whole key shows.
30. A hidden value that repeats itself (a period of 20 characters, say) beside another long run of the same letters costs time with the square of the length in a line of JSON under Node: 2.4 s for 500,000 characters, 9.7 s for 1 million, 45 s for 2 million. 0.5.0 takes as long. findCopies and hidePiece look at each period. Base64 that does not repeat itself takes 2 s for 8 million. Found while checking secrets-shield-core#111.
