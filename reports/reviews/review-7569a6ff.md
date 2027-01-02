# Review of 9759a3af..7569a6ff (branch v050)

Result: 2 blockers (both by the letter of the brief: v0.4.0 hid the value and KNOWN-MISSES.md does not list the shape; both rare, both also in before), 5 other faults. F1 is not a blocker: the outer line and the inner object still parse. The four faults of review-0892e6fa.md are repaired for the inputs given there, except that one copy of blocker 4 is left (blocker 1 below).

Notation: `<V>` is a fake 18 character secret, `<P>` a made-up key `sk-` and four lower-case words. `ESC` is the real byte. `[M]` is the assignment mark, `[S]` an earlier slack-token mark in the input. "new" is /tmp/ssc-final38, "before" /tmp/ssc-tip36, "v0.4.0" /tmp/ssc-rel040b. Scripts and outputs are in /tmp/rev38.

## Blocker

### 1. redactJsonLine hides a key in one string and shows it in another string of the same line (isCutFileName, keysOutsideNames)

Input: `{"env":"API_KEY=<P>","out":"see ...<P>.md"}`

| function | new | before | v0.4.0 |
|---|---|---|---|
| `redactJsonLine` | `{"env":"API_KEY=[openai-key mark]","out":"see ...<P>.md"}` | same | both hidden |
| `redact`, `redactText` | both hidden | second shown | both hidden |

- Also with `{"api_key":"<P>","out":...}`, with the two strings inside a document in a string, and through `redactDeep(["API_KEY=<P>","...<P>.md"])`.
- Cause, by reading: the first walk of redactJsonLine reads each string alone. When the raw line is read afterwards, the key is already a mark, so keysOutsideNames no longer finds it.
- docs/API.md says "the same value nowhere else in the text in another form (`redactDeep` compares within one string only)". It does not name redactJsonLine. KNOWN-MISSES.md has no entry for the exemption at all.
- Plausibility is low: a key of words only, copied behind three dots and before `.md`. I count it because v0.4.0 hid it and it is not listed. Comparing over the whole line, or an entry in KNOWN-MISSES.md that names the exemption and this limit, would close it.

### 2. A cookie value with a code and an earlier mark glued to it (older than this range; new and before are the same)

Input text: `ESC[mCookie: session=<V>ESC[m[S]`. New and before show `<V>` in every function. v0.4.0 hid it in `redact` and `redactText` of a document inside a string, and of a line where the code is written as text; its other functions showed it, and without a code it shows it too.
- `cookie-value-partly-a-marker` in KNOWN-MISSES.md is the nearest entry. It describes a token with text glued to it, not a plain value with a code and a mark behind it, so by its words this shape is not listed. Widening that entry would close it.

## Other faults

**F1. redactJsonLine writes an extra mark behind a JSON object that stands after other text in a string (hideBothStrings; now in more places than before).**
Input text: `[S] run {"pw":"sshpass -p'ESC[0m\"}Cookie:session=<V>"}`, called as `redactJsonLine(JSON.stringify({n: <text>}))`.
- new: `[S] run {"pw":"sshpass -p'[M]"}[M]`, count 3 for one command
- before: `[S] run {"pw":"sshpass -p'[M]"}`, count 2
- v0.4.0: `[S] run {"pw":"sshpass -p'ESC[0m\"}Cookie:session=[M]"}`, count 1
- Without `[S]`, new and before both write the extra mark. New in this range: with an earlier mark in the string, and, without one, when the string stands in a document inside a string (`{"d":"{\"cmd\":\"run {...}\"}"}`). Also with `mysql -p'`, `curl -u me:"`, `["..."]` in place of the object, and `Bearer`, `https://u:<V>@h` or a second quote as the secret.
- Cause: the new guard asks whether the whole string is a JSON document. Here it is text with a document in it, so the quote inside passes for its end, as in the old blocker 3.
- Not a blocker: the outer line parses, the object itself still parses, and I saw no ordinary text lost. But `run ` followed by "the rest is JSON" no longer holds.
- Not seen in 36 directed shapes with nested objects, two documents in one string, or text behind the object. The random run did find it with a nested object (`{"tool":"Bash","input":{"cmd":...}}`), when the secret itself holds the same closing brackets.

**F2. An earlier mark is counted as a new secret (hideBoth; new in this range).**
Input text: `password=<V>ESC[0m[S]`, `redactJsonLine` of it as a line. New: `password=[M]ESC[0m[S]`, hits `assignment 1, slack-token 1`. Before: `password=[M]ESC[0m`, 1 hit (the old mark was lost). v0.4.0: the text as in new, 1 hit. The text is better than before, the count is wrong. Cause: `first` swallowed the old mark, `second` kept it, so it looks like a find that only `second` has. The same with `token: <V>ESC[0m` and an earlier jwt mark.

**F3. redactText counts more than before for one secret.** `ESC]8;;hBELsshpass -p'xESC]8;;http://h/aESC\ESC[0mCookie:session=<V>` as a line: 3 hits, before 2, one mark in the output of both; the plain text gives 2.

**F4. keysOutsideNames compares the exact match only.** Same exemption as blocker 1, and one KNOWN-MISSES.md entry for it would cover these too. The name shows, the other copy is hidden or longer, in `redact`, `redactText` and `redactJsonLine`; v0.4.0 hid the copy in the name:
- `q=%22<P>%22`, line end, `...<P>.md`, and the same with a written `\n` directly before the key: openaiKey48 does not match there, a later pass hides that copy. This also makes the API.md sentence untrue.
- `API_KEY=<P>-x9` or `API_KEY=<P>-` and then `...<P>.md`: the shorter value is not the same value. Arguably right.
- `--api-key ...<P>.txt`, `Bearer ...<P>.txt`, `key: ...<P>.txt` still show. They are what the exemption allows.

**F5.** Moved: it is blocker 2 above.

**F6. redactText takes the end of a string in a document behind other text (older; no code needed).** Input text: `run ["docker login -p '<V>\\","keep"] end` as a line. New and before: `run ["docker login -p '[M]"keep"] end`, so the inner array is broken. v0.4.0 kept it whole and showed `<V>`. The same with a link ended by `ESC \` in place of the last backslash; with two documents or no later quote, the text behind the object goes too. `redact` of the plain text and `redactJsonLine` are right. I read it as covered by "the hidden stretch can run past the end of the string" in `tool-argument-list`; API.md says without that limit that a value never goes past the end of its string, "for each object or array with other text around it".

## The five questions

**readPastCodes: no fault found.** Without a mark: in 25,731 random texts there was no hidden secret without any mark, no hit without a mark, no change without a hit, and no secret that is hidden without codes and shown with them (before: 1 such text in 24,719). In 41,289 more texts new and before gave no different number of marks, lost no word and showed no secret that v0.4.0 hid. By reading: a stretch gets no mark only when one stands in it or directly before it. The number of marks and hits is not always that of the text without codes (`Cookie: session=ESC[1;31m<V>"]}` has one more), about 2% of the texts, equally in before.
In `docker login -p 8"nESC]0;tBELCookie: word"` new hides what stands in the open quote, and before and v0.4.0 did not. That is what the text without the code gives, so I do not count it.

**hideBoth: F2 only.** Marks at the start, at the end, side by side, with a code between them, with the same short words repeated between them, and in text of several lines: none lost, doubled or moved in the directed shapes, and no short repeated word lost in the random runs that the text without codes keeps, but for one text where v0.4.0 loses it too. By reading: the character that stands for a mark is in neither redaction, so it always falls in a stretch and cannot reach the output.

**hideBothStrings: no secret found that shows because of the new guard.** An instrumented copy recorded each time the joined text was no JSON and `first` was kept: 40 of 7,672 random documents, all through redactJsonLine. In 17 of them the second reading had hidden more in that string; in none of the 17 did the final output show a secret that v0.4.0 hides. hideBoth never failed to place a redaction in that run.

**isCutFileName**: blocker 1 and F4. Hidden now, as wanted: `.env`, one long word, four dots, `export K=...`, `api_key: ...`, a code directly before the dots, and the same key in an assignment, Bearer header, `x-api-key`, URL password, `curl -u` or cookie elsewhere in the same string, also when a code cuts it.

**Random test** p52.ts is p51 with docker login, netrc, config set, private keys, two documents in one line, arrays and keys that hold the secret name, and checks for lost words, marks, counts and document shape. p53 to p57 compare new, before and v0.4.0 directly and reduce what they find.
- New: 25,731 texts and 1,934 documents. redactJsonLine broke no document; before broke 8 of 1,910. 4 results showed a secret that v0.4.0 hid; before has the same 4. Those I reduced, and those of a longer run, are all the third shape of `terminal-code-gaps`: a quoted secret name, a written code and an escaped quote behind the value.
- Documents behind other text in a string (p57, 3,202): 7 results of F1 that before does not have, 16 that before has too.
- Words lost that v0.4.0 kept: about 4% of the texts, at the same rate in before; the examples printed stand behind an open quote of a tool password.

## Not checked

- redactBlocks, redactAnsi, the scan functions, the bridge; time and memory; text over a few KB.
- The changed API.md sentences about link codes, except that unquoted `sshpass -p<V>` with a real link does lose all before its `;;`.
- I looked at the shortest or first examples of each kind, not at every one. The second run of p57 (seed 77) was stopped by its time limit and gave no totals; its examples are F1 and F6.
- Fault patterns were compared with KNOWN-MISSES.md from line 490 on in full, and before that by search only.
- No test suite was run and no repository file was changed except this report.
- Deviations: some helper scripts and script edits were made with `bun -e` or `cp` and not with fastedit; `grep` and `sed` were used on my own output files; twice two of my scripts overlapped for a short time.
