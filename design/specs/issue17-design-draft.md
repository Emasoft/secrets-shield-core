# Issue 17 design draft: leave tokens already masked by more than 50 percent alone

Status: DRAFT for the main agent (design only, no tracked file changed). Branch v050, worktree `.claude/worktrees/v050`.
NOT SOLVED HERE: the headline ellipsis / three-dots truncation case (C2, C3, S1). A character count cannot reach 50 percent for a 1- or 3-character mark; it needs an owner ruling (section 4, option A or B) before implementation.
Raw probe output: `reports_dev/sonnet-worker/issue17-probe-output.txt`; probe script: `reports_dev/sonnet-worker/scratch/issue17-probe.ts` (fake values built at run time, prints only hidden/visible). Probe method: "visible" = output text unchanged; "hidden" = changed and a per-case visible substring (the random body part, or prefix plus body part) no longer present; "PARTIAL" = changed but that substring still present (none seen). The verdict depends on that chosen substring, not on a whole-value check.

## 1. How a value is hidden today (read in core/patterns.ts, core/rules/*.ts)

- Provider rules (`TOKENS`, patterns.ts L61-115) run in order through `applyRuleFrom` (L232-250). The captured `secret` is skipped only when it is empty or a whole marker (`MARK`, L20). No placeholder or mask check there.
- Rule classes decide which mask characters fall INSIDE the matched token: classic GitHub `[A-Za-z0-9]{20,255}` and sk- `[A-Za-z0-9_-]{20,}` include `x`/`X` but not `*`, bullet, `.` or the ellipsis character; `bearerToken`/`bearerBare` (key-material.ts) include `.` (so three dots are inside) but not `*`, bullet or ellipsis.
- Consequence: an x run is inside the provider match; stars, bullets and the ellipsis cut the match, so a short visible prefix falls below the rule floor (GitHub classic body 20, sk- 20) and only the assignment-like passes see the whole value.
- Assignment-like passes judge the value with `looksSecret` (L174-186): `redactAssignments` line pass (L571-), `hideJsonPair`/`hideEscapedPair` (JSON plain and escaped), `inlineHides` (L681-702). `looksSecret` returns false for `PLACEHOLDER` (L128): whole-value `*+`, `x+`/`X+` (flag `i`), `...`, the ellipsis char, `[redacted]` and others. Quoted values of 3+ chars with no space are hidden.
- `isConstantReference` (L564-569) is checked before `looksSecret` in the line pass only; it exempts a bare CONSTANT_CASE value (<=24 chars) under the `credentials.json` key followed by a comma. Unrelated to masks.
- Passes NOT judged by `looksSecret`: URL passwords, connection strings (`CONN`), cookies, curl cookies, GitLab session windows, jwtWide.

## 2. Today (probe, 5 contexts: prose / env `NAME=` / quoted `api_key = "..."` / JSON / Authorization Bearer)

| case | prose | env | quoted | json | bearer |
|---|---|---|---|---|---|
| C1 full GitHub classic (40) | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C2 prefix + 12 visible + ellipsis char | visible | hidden asg | hidden asg | hidden asg | hidden bearer |
| C3 prefix + 12 visible + three dots | visible | hidden asg | hidden asg | hidden asg | hidden bearer |
| C4a 11 + 14 stars + 11 (mask 35%) | visible | hidden asg | hidden asg | hidden asg | hidden bearer |
| C4b 4 + 14 stars + 4 (mask 54%) | visible | hidden asg | hidden asg | hidden asg | visible* |
| C5 8 + 28 x (mask 70%) | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C6 8 + 28 bullets (mask 70%) | visible | hidden asg | hidden asg | hidden asg | hidden bearer |
| C8 32 + 4 stars (short mask) | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C9a 20 visible + ellipsis (60% visible) | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C9b 20 visible + 16 stars | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C9c 20 visible + 16 x | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C10a full key + 30 x | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| C10b full key + 30 stars | hidden gh | hidden gh | hidden gh | hidden gh | hidden gh |
| S1 sk- + 8 + ellipsis | visible | visible* | hidden asg | hidden asg | visible |
| S2 sk- 48 full | hidden oai | hidden oai | hidden oai | hidden oai | hidden oai |
| S3 sk- 8 + 40 x | hidden oai | hidden oai | hidden oai | hidden oai | hidden oai |
| S4 sk- 48 full + 30 x | hidden oai | hidden oai | hidden oai | hidden oai | hidden oai |
| B1 7 chars + three dots | visible | hidden asg | hidden asg | hidden asg | hidden bearer |

`*` = depends on whether the random fake body holds a digit (bearerBare digit lookahead; unquoted looksSecret length/digit test): test values must fix their digits.
Bracketed 10-char marker as a password value: plain quotes, escaped JSON, code string holding escaped JSON, JSON, env: all VISIBLE today in both `redact` and `redactText` (PLACEHOLDER `\[redacted\]`, issue #12). The first shape of issue 17 is already met; `tests/redacted-placeholder.test.ts` L12-17 pins quoted/JSON/escaped-JSON. Only the code-string-holding-escaped-JSON form may need one added assertion.

## 3. Proposed rule (smallest)

One new predicate in core/patterns.ts, next to PLACEHOLDER: `alreadyMasked(value: string): boolean`.

Mask runs (each a flat single-class run, no repeated group, so no REGEX_DOS flag): the ellipsis char U+2026 (1+), `.` (3+), `*` (3+), `x` (4+), `X` (4+), bullet U+2022 (3+). WHY x/X need 4: a natural `xxx` can occur in a random base62 body.

Condition, judged on the value given (the captured provider token, or the assignment value) and nothing outside it:
1. M = total length of mask runs, L = value length. Masked only if `2*M > L` (strictly more than 50 percent).
2. Complete-key guard: split the value on mask runs; if ANY visible segment, on its own, matches any provider rule of `TOKENS` (searched with `segment.search(rule.pattern)`, which saves and restores lastIndex; or a replace, the file convention), the value is NOT masked. A complete key followed or padded by a long run therefore stays flagged even past 50 percent.
3. Otherwise masked: return true.

Call sites (the predicate lives in one function; two one-line guards use it):
- `applyRuleFrom` L240: `if (secret === "" || MARK.test(secret) || alreadyMasked(secret)) return match` (covers every provider rule and the escape run `applyAfterEscapes`).
- `looksSecret` L175: add `|| alreadyMasked(value)` beside `PLACEHOLDER.test(value)` (covers line, JSON, escaped JSON and inline assignment passes).

Expected after the change: exempted C4b, C5, C6, S3 (all contexts that see the whole value). Still flagged: C1, C2, C3, C4a, C8, C9a-c, C10a-b, S1 (quoted/json), S2, S4.

Interaction:
- PLACEHOLDER keeps the 100-percent whole-value cases; the new predicate is the partial case. Order irrelevant (both return "not secret").
- `isConstantReference` independent. An `X`-run CONSTANT_CASE value (card style `XXXX-XXXX-XXXX-1234`, M=12 of 19) becomes exempt under any secret name: intended (owner card-number example).
- An exempted value is never added to `found`, so it is not propagated.
- Not covered (stay hidden, fail closed): URL passwords, `CONN` connection strings, cookies, curl cookies, GitLab session windows, jwtWide. Disclose; extend only on a reported case.

## 4. Open decision: the ellipsis and three dots (owner wording vs janitor proposal)

The owner wording is "truncated or ellipsed for more than 50 percent of its ORIGINAL length". A character count inside the matched token cannot measure that: the ellipsis is 1 character and three dots are 3, so under the janitor rule a truncated value (C2, C3, S1) is exempt only if 0-2 characters stay visible. C2/C3 stay hidden in assignment contexts (and are already visible in prose, because the visible prefix is below the provider floor).
Options for the owner:
- A (this draft): janitor rule as written; ellipsis/dots count only by their characters. Smallest, fails closed.
- B: for a value ending in one truncation mark and starting with a fixed-length family prefix (GitHub classic 40, fine-grained 93, AWS key id 20, ...), compare visible length with the family length. Needs a family-length table (new data, each length to be sourced); reveals the visible prefix in assignment contexts. Separate change.

## 5. False-negative risk

- A real secret with a natural run that is more than half of it (a password of mostly `x` or `*`, or a dotted value) is left visible. Accepted only if the owner accepts; no corpus measured.
- A generic (non-provider) password padded with a long run is left visible: the complete-key guard knows only provider shapes (issue asks "real key"; a generic password has no completeness test). Disclose.
- A real provider key cut below its floor and padded (8 visible + 28 x) is left visible: that is the intended exemption (the 8 chars are the card-last-four analogue).
- A mask run of a different character (U+25CF black circle, U+00B7 middle dot, `#`) is not in the set: stays hidden (fail closed).

## 6. Tests (new file `core/tests/already-masked.test.ts`; values built from parts at run time, digits fixed)

Stay flagged (fail if the guard is too wide):
- `full key stays hidden` (C1, every context).
- `key with a short mask stays hidden` (C8, 32 visible + 4 stars; and 32 + 4 x).
- `key with 50 percent or more visible stays hidden` (C9a, C9b, C9c; plus an exact-50-percent case 2*M == L, e.g. 20 visible + 20 x in a 40-char value).
- `complete key padded by a long run stays hidden` (complete GitHub classic + 60 x, M > 50 percent; complete + 60 stars; complete sk- 48 + 60 x).
- `mask of 35 percent stays hidden` (C4a).
Exempted (fail if the rule is removed):
- `token with an x run over half its length is left` (C5 prose/env/quoted/json; S3).
- `assignment value with stars over half is left` (C4b quoted/json/env).
- `assignment value with a bullet run over half is left` (C6).
- `card-style X groups are left` (XXXX-XXXX-XXXX-1234 as a password value).
- Marker: add the code-string-holding-escaped-JSON form to `redacted-placeholder.test.ts` if absent.

Mutation checks (each must turn at least one test red):
1. `2*M > L` -> `2*M >= L`: exact-50-percent test fails (its visible segment is below the 20 floor, so the guard does not keep it flagged).
2. `2*M > L` -> `true` (drop the share test): C4a test fails (C8 does not: its 32-char visible segment is caught by the complete-key guard).
3. Remove the complete-key guard (step 2): padded-complete-key tests fail.
4. Remove the `alreadyMasked` call in `applyRuleFrom`: C5/S3 tests fail (x runs are inside the provider match).
5. Remove the call in `looksSecret`: C4b/C6 tests fail.
6. x minimum run 4 -> 1: test `key whose body holds short x runs stays hidden` fails (fixed fake body of 9 repeats of three x and one letter: 27 of 40 counted as mask, every segment too short for the guard). Add that test to the stay-flagged list.
7. Drop the bullet from the set: C6 test fails.

## 7. Not done here
No tracked file edited; test suite not run; no family-length table sourced (option B).
