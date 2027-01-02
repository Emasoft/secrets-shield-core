# Issue 110: why the new pass showed values, and the repair

> Working report of an agent, 2027-01-02. NEW is the first version of the rules for credential files (c938f4b8), BEFORE is 62f197ed, V050 is 832b6f55, V040 is v0.4.0. What holds today is in the report one folder up. The programs that still serve are in `tools/checks/reviews/recheck/`, the others that this report names in `notes/` there. The exact input of an item stands in its program, not always here.

Code measured: `NEW` (next plus `core/credential-files.ts`). BEFORE = `BEFORE`. The repair is in `cause/core` (only `patterns.ts` differs from `NEW/core`). The full test suite was not run.

## Cause

`redactInto` calls the new pass last (`core/patterns.ts:1734`, function at 1737-1749, it records values in `found` at 1745). `redactInto` is not the last step of a redaction: later readings of the same text are compared with and built on its output. The marks of the pass change what those readings see.

1. **A mark starts a new word.** Smallest text: `JSON.stringify({a: T, auth: <B>})`, T = a URL with the scheme `s`, the user `u` and the password `<w>`, and right behind it `@<B>mysql <w>curl -u:<v>`, through `redactText`. `<B>` is base64 of `u:<v>` without `=` padding. With `<B>` in front, `mysql` is glued to a word and is not read as a command. The mark in the place of `<B>` frees it, the reading takes `mysql` as a command and passes over the `curl` behind it (`core/tool-commands.ts:168`, by the trace of the interrupted run), so `curl -u` is not read. With a padded `<B>` (ends in `=`) BEFORE shows `<v>` too.
2. **The pass takes a terminal code with the value.** Smallest text: `JSON.stringify({a: T})`, T = `<v>mysql -p<w>"passwd":"<v>"h:9:a:b:<v>ESC[31m`, through `redactJsonLine`. The `.pgpass` span of the pass ends in the code (20 of 20 runs; `core/credential-files.ts:26`, the password class allows ESC). BEFORE keeps the code and therefore reads the string a second time (`hideRestPastCodes`), which hides `<w>`. NEW has no code left (by the trace of the interrupted run).

Smallest texts on each version, 20 random rounds, number of rounds that show the value:

| text | NEW | BEFORE | 0.5.0 | v0.4.0 | repair |
|---|---|---|---|---|---|
| leak 1 | 18 | 0 | 0 | 20 | 0 |
| leak 1 with the name `identitytoken` for `auth` | 18 | 0 | 0 | 20 | 0 |
| leak 2 | 20 | 0 | 0 | 20 | 0 |

## Repairs tried

| repair | replay of the 4 losing places: lost | smallest texts | forms of p7 | hides less than NEW (random) | CPU, text without credential files |
|---|---|---|---|---|---|
| record nothing in `found` | 0, 1, 3, 1 | two of three still shown | not run | not run | not run |
| pass only over the finished result | 0 | hidden | same as NEW | yes (106 of 4900 results, glued texts) | as BEFORE |
| two readings, always | 0 | not run (targeted check 0) | same as NEW | none seen | about twice BEFORE |
| **two readings, only where the pass changed one (chosen)** | 0 | hidden | same as NEW | none seen | as BEFORE |

The chosen repair reads the text as before. Where the pass (or one of the two new names) changed something, it reads it once more with both off and hides what either reading hides (`hideBoth`, `hideBothStrings`). If the two cannot be joined, the reading without the pass is returned, which is the BEFORE result.

"Pass only over the finished result" is simpler and cheaper on texts with credential files (CPU of one run over 300 such texts: 1.65 s, against 1.88 s NEW, 1.27 s BEFORE, 3.17 s chosen). It was not chosen: it leaves values visible that the current pass hides when a tool rule eats the name in front of them, and a second redaction changed its output more often (65 of 3066 results against 36 of 3108 for NEW).

## Figures of the chosen repair

Random program (`cause/tools/dbg.ts`, 40 s, two at a time):

| seed | results | differ from BEFORE | lost | broken | unrepaired: lost, first at |
|---|---|---|---|---|---|
| 3 | 30356 | 21118 | 0 | 0 | 1, 8495 |
| 4 | 29292 | 20417 | 0 | 0 | 1, 8108 |
| 21 | 37612 | 26338 | 0 | 0 | 3, 23730 |
| 22 | 37452 | 26082 | 0 | 0 | 1, 14924 |

- The share that differs from BEFORE (70 %) is the same as without the repair.
- Seeds were picked because the unrepaired code loses on them; seeds 1, 2, 5-14, 16-20, 23 and 24 showed no loss on it and so prove nothing. Seed 15 showed one and was not used.
- A copy of the repair with the pass and the two names fixed off differs from BEFORE in 0 of 12950 results of the wider check (seed 1, its texts hold both names): the second reading is the BEFORE reading.
- Targeted check of the two leaks (`tools/check.ts`, against BEFORE and v0.4.0): unrepaired 948 results show more in 215 rounds; repair 0 in 250 rounds.
- Wider check (`tools/wide.ts`, more forms, 14 entry points; seeds 1 and 3 before a last move of comments, 3906 and 3668 results; seeds 1 and 5 on the final code, 784 and 896): no result shows more than BEFORE or NEW, or more than v0.4.0 on `redact`, `redactText` and `redactJsonLine`; no broken JSON, no error. A second redaction changes the text in 0.8 to 1.5 % of results (NEW on seed 1: 1.2 %, the repair on seed 1: 1.0 %).
- The wider check does not catch the two leaks: the unrepaired code also showed nothing more than BEFORE in it (3108 results). It adds the further entry points, broken JSON, errors and the comparison with NEW.
- `p7.ts` forms: output identical to the unrepaired run (`tools/p7.ts` is a copy that imports the repair).
- CPU: text without credential files 1.25 s against 1.19 to 1.25 s BEFORE. Text where the pass hits: 2.5 times BEFORE, 1.7 times NEW.
- Single test files, all pass: the draft `credential-files` 33, `known-misses` 72, `json-line` 147, `patterns` 822 (in name-filtered parts, the whole file did not end within 50 s), `raw-and-decoded` 57, `ansi` 32, `json-whole` 16, `redact-bridge` 15, `default-values` 13, `pipeline` 12, `member-names` 10, `secret-names` 5, `redact-text` 3. The first four ran on the final code, the other nine before a last move of comments and declarations.

## Limits

- The second reading is switched by a module variable. This holds because every function involved is synchronous.
- The machine was loaded (load 26 to 95); result counts per 40 s vary widely. CPU times are single runs and carry the same noise.
- v0.4.0 shows both smallest texts. The repair hides them.
- An error thrown by the first reading is not caught, as in the unrepaired code. No run showed one.

## Best repair (against `NEW`)

```diff
--- a/core/patterns.ts
+++ b/core/patterns.ts
@@ -218,12 +218,46 @@
   return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/[-.]/g, '_')
 }
 
+// The pass of core/credential-files.ts runs inside redactInto, so its marks and the values it records change what later readings see: a mark in front of `mysql` made it the start of a word, and a value that
+// took a terminal code left no second reading. Both showed a value that the version before the pass hid. So where the pass changes a reading, the text is read a second time without it, and what either reading
+// hides is hidden (secrets-shield-core#110).
+// Set while the reading without the pass of the credential files runs: that reading is the one of the version before the pass.
+let isFilesOff = false
+// Counts the places where the pass changed a reading. Where it did not move, the two readings are the same and the second one is not made.
+let filesSeen = 0
+function without<T>(run: () => T): T {
+  const was = isFilesOff
+  isFilesOff = true
+  try {
+    return run()
+  } finally {
+    isFilesOff = was
+  }
+}
+
+/** One string of two readings of `original`: what either hides, line by line, a JSON line string by string. `first` stays when the two cannot be joined. */
+function joinReadings(original: string, first: string, second: string, hits: Hits): string {
+  if (first === second) return first
+  const [lines, one, two] = [original.split("\n"), first.split("\n"), second.split("\n")]
+  if (lines.length !== one.length || lines.length !== two.length) return keepDocuments(original, hideBoth(original, first, second, hits))
+  const joined = lines.map((line, i) => (isJsonDocument(line) && isJsonDocument(one[i]!) ? hideBothStrings(line, one[i]!, two[i]!, hits) : hideBoth(line, one[i]!, two[i]!, hits)))
+  return keepDocuments(original, joined.join("\n"))
+}
+
 // WHY three more name regexes (TRDD-0UVFDPQP, secrets-shield-core#7), matched on snakeName(name) except EXTRA:
 // GLUED: `PGPASSWORD`, `MYSQLPASSWORD` and `newpassword` write the secret word with no joiner, so SECRET_NAME (which wants `_`, `.`, `-` or an edge before it) missed them and `PGPASSWORD=...` stayed visible even as a whole line.
 // EXTRA: `SSHPASS` (read by `sshpass -e`) and `REDISCLI_AUTH` (read by `redis-cli`) are password variables that hold no secret word; `identitytoken` and `registrytoken` stand in a Docker config.json (secrets-shield-core#110). WHY the RAW name, exact upper case: on snakeName a JSON pair `"sshpass": "1.10-1"` (the version of the npm package sshpass) was hidden.
 // SESSION: a bare `session`, `sessionid` or `sessid` is a secret only with a key-shaped value, like STORAGE_KEY: `session=<44 base64>` was visible, but `SESSION=dev` or `session=1` must not be hidden.
 const GLUED_SECRET_NAME = /[a-z0-9](password|passwd|passphrase)$/
-const EXTRA_SECRET_NAME = /^(SSHPASS|REDISCLI_AUTH|identitytoken|registrytoken)$/
+const DOCKER_NAME = /^(identitytoken|registrytoken)$/
+const EXTRA_SECRET_NAME = {
+  test: (name: string): boolean => {
+    if (/^(SSHPASS|REDISCLI_AUTH)$/.test(name)) return true
+    if (isFilesOff || !DOCKER_NAME.test(name)) return false
+    filesSeen++
+    return true
+  },
+}
 const SESSION_STRONG_NAME = /^(session|sessionid|sessid)$/
 
 function isSecretName(name: string): boolean {
@@ -1736,11 +1770,13 @@
 
 /** The values that only the format of a file marks (core/credential-files.ts). WHY last: it can only add, and no value that it leaves in part goes back to another rule. */
 function redactCredentialFiles(text: string, hits: Hits, found: Map<string, string>, isWalked: boolean): string {
+  if (isFilesOff) return text
   let out = text
   // From the end, so the places of the spans before stay right.
   for (const { start, end, kind } of credentialSpans(text, isSecretName, looksSecret, isWalked).reverse()) {
     const value = text.slice(start, end)
     if (!Object.is(value.replace(MARKS, ""), value)) continue
+    filesSeen++
     hits[kind] = (hits[kind] ?? 0) + 1
     if (propagates(value)) found.set(value, kind)
     out = out.slice(0, start) + mark(kind) + out.slice(end)
@@ -2062,6 +2098,15 @@
 
 /** redact without keepDocuments: `text` with each secret replaced by its mark and nothing else changed, also when a JSON document in it is broken by that. For a caller that has to find the place of each mark (scan/redact.ts). */
 export function redactAsText(text: string): { text: string; hits: Hits } {
+  const seen = filesSeen
+  const on = textByRules(text)
+  if (isFilesOff || filesSeen === seen) return on
+  const off = without(() => textByRules(text))
+  const hits: Hits = { ...off.hits }
+  return { text: hideBoth(text, off.text, on.text, hits), hits }
+}
+
+function textByRules(text: string): { text: string; hits: Hits } {
   const hits: Hits = {}
   const found = new Map<string, string>()
   return { text: readPastCodes(text, hits, found, readPieceAndKnown), hits }
@@ -2733,6 +2778,27 @@
  * Walks 3 and 4 then read each JSON line of a string as JSON (readJsonLines, TRDD-CAZIKQVH).
  */
 export function redactDeep(value: unknown): { value: unknown; hits: Hits } {
+  const seen = filesSeen
+  const on = deepByRules(value)
+  if (isFilesOff || filesSeen === seen) return on
+  const off = without(() => deepByRules(value))
+  const originals: string[] = []
+  const wider: string[] = []
+  mapStrings(value, node => (originals.push(node), node))
+  mapStrings(on.value, node => (wider.push(node), node))
+  const hits: Hits = { ...off.hits }
+  let i = 0
+  let isChanged = false
+  const joined = mapStrings(off.value, node => {
+    const at = i++
+    const next = joinReadings(originals[at]!, node, wider[at]!, hits)
+    if (!Object.is(next, node)) isChanged = true
+    return next
+  })
+  return { value: isChanged ? joined : off.value, hits }
+}
+
+function deepByRules(value: unknown): { value: unknown; hits: Hits } {
   const hits: Hits = {}
   const found = new Map<string, string>()
   const originals: string[] = []
@@ -3058,6 +3124,27 @@
 }
 
 function readJsonLine(line: string, keep: typeof keepDocuments): { text: string; hits: Hits } {
+  const seen = filesSeen
+  const on = lineByRules(line, keep)
+  if (isFilesOff || filesSeen === seen) return on
+  // A line that is not JSON goes through redact(), which joins the two readings itself.
+  try {
+    JSON.parse(line)
+  } catch {
+    return on
+  }
+  const off = without(() => lineByRules(line, keep))
+  const hits: Hits = { ...off.hits }
+  const both = hideBothStrings(line, off.text, on.text, hits)
+  try {
+    JSON.parse(both)
+  } catch {
+    return off
+  }
+  return { text: both, hits }
+}
+
+function lineByRules(line: string, keep: typeof keepDocuments): { text: string; hits: Hits } {
   try {
     JSON.parse(line)
   } catch {
@@ -3222,6 +3309,20 @@
  * Walks 3 and 4 then read each JSON line of a text as JSON (readJsonLines, TRDD-CAZIKQVH).
  */
 export function redactBlocks(content: readonly Block[]): { content: Block[]; hits: Hits } {
+  const seen = filesSeen
+  const on = blocksByRules(content)
+  if (isFilesOff || filesSeen === seen) return on
+  const off = without(() => blocksByRules(content))
+  const originals: string[] = []
+  const wider: string[] = []
+  mapBlockTexts(content, text => (originals.push(text), text))
+  mapBlockTexts(on.content, text => (wider.push(text), text))
+  const hits: Hits = { ...off.hits }
+  let i = 0
+  return { content: mapBlockTexts(off.content, text => { const at = i++; return joinReadings(originals[at]!, text, wider[at]!, hits) }), hits }
+}
+
+function blocksByRules(content: readonly Block[]): { content: Block[]; hits: Hits } {
   const hits: Hits = {}
   const found = new Map<string, string>()
   const originals: string[] = []
```
