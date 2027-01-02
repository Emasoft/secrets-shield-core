# Issue 16 design draft: bounded exemption for numeric literals and block-glyph bars (DRAFT, NOT APPROVED, NOTHING BUILT)

Source: Emasoft/secrets-shield-core#16 (janitor #410). Owner decision 2026-12-19: design first, no code before approval.
Worktree read: `.claude/worktrees/v050` (head e42848a, includes issue 17 `alreadyMasked`).
Evidence: probes `reports_dev/sonnet-worker/scratch/issue16-probe.ts`, `issue16-probe2.ts`; outputs `reports_dev/sonnet-worker/issue16-probe-out.txt`, `issue16-probe2-out.txt` (hidden/visible only, no values).
Markers: VERIFIED = read in code or seen in the probe. UNVERIFIED = design claim, not built, not tested.

## 1. How the decision is made today (VERIFIED, core/patterns.ts)

- `redactAssignments` (L588-627): a line `NAME=value` / `name: value` / `const NAME = value;` is hidden when `isSecretName(name)` and `looksSecret(value, quoted)`. JSON pairs (`hideJsonPair`) call `looksSecret` with quoted=true when the closing quote is there.
- `inlineHides` (L704-718, mid-line pass) and `redactConnectionStrings` also end in `looksSecret`.
- `looksSecret` (L190-202), in order: empty / marker / `PLACEHOLDER` / `alreadyMasked` -> left; markers stripped and re-judged; `/^\d{1,7}$/` -> left (BEFORE the quoted branch, so quoted and JSON too); quoted -> hidden when length >= 3 and no whitespace; unquoted -> left when it holds whitespace or `( ) [ ] { } ; ,`, or is a dotted identifier; else hidden when (length >= 6 and has a digit) or length >= 16.
- So each issue-16 shape is hidden only by the last unquoted line: numeric shapes by "length >= 6 with a digit", the 16-glyph bar by "length >= 16".

## 2. Probe results today (VERIFIED, redact() and redactText() agree on every case)

Forms: env `SECRET_ROTATION_MS=v`, yaml `token_epsilon: v`, ts `const TOKEN_BAR = v;`, py `API_TOKEN = v`, mid-line `run x; secret=v now`, quoted env, JSON.

| case | today |
|---|---|
| J1 1+3+3 underscore (9 chars), J2 3+3 (7), J3 2+3 (6) | hidden, all 7 forms |
| J4 grouped whole + 3-digit fraction (9) | hidden, all forms |
| J5 1 whole digit . 6 fraction digits (8) | hidden, all forms |
| J6 2-digit `*` 4-digit (7) | hidden, all forms |
| J7 8-glyph ascending eighth-block ramp x2 (16); 2-glyph bar 8+8; 1-glyph bar 16 | hidden, all forms |
| bare 4, 6, 7 digits (PIN shapes) | VISIBLE, all 7 forms incl. quoted and JSON |
| `4_821` (5 chars) | visible unquoted (under 6 chars), hidden quoted/JSON |
| `482_193` (6 digits, 7 chars) | hidden, all forms |
| 8 and 12 digits bare; 8, 9, 12 digits in `_` groups; 7 digits as 1_3_3 | hidden, all forms |
| one-dot 4.6, 8.2, 1.6 (non-round); grouped 1_3_3.3 (13) | hidden, all forms |
| chains of 4x4-digit and 5x2-digit; 2/4 with `/`; 2%4 with `%`; 4*4 | hidden, all forms |
| braille 16, 64 | hidden, all forms |
| braille 4, 8, 15 | VISIBLE unquoted (no digit, under 16 chars); braille 4 hidden quoted/JSON |
| 15 arbitrary block glyphs; 2-glyph bar of 10; ramp x1 (8) | VISIBLE unquoted (same reason) |
| 64 block glyphs of 2 kinds in binary order; 16 arbitrary of 32 | hidden |
| 16 bullets U+2022 | VISIBLE (issue 17 mask rule, already) |

Pre-existing gaps the issue text assumes closed (not caused by issue 16, VERIFIED by probe):
- G-a: a 1-7 digit bare value (a 4-6 digit PIN) is visible in every form today, quoted and JSON included (patterns.ts L196).
- G-b: any unquoted value under 6 characters is visible (a PIN with one separator, `4_821`).
- G-c: an unquoted value with no digit under 16 characters is visible: braille of 1-15 glyphs (up to 15 encoded bytes) and any block-glyph text. The issue asks for a test that braille "of any length" stays hidden; that test FAILS today for unquoted braille 1-15. Fix by a separate strengthening card (unquoted value holding any U+2800-U+28FF char -> hidden) or record a KNOWN MISS. Out of scope of issue 16; owner to decide.

## 3. Recommended design (variant B, "significant digits"), UNVERIFIED

Where: `looksSecret`, inside the UNQUOTED path only, right after the `if (isQuoted) return ...` line: `if (isPlainNumber(value) || isBarGlyphs(value)) return false`.
Consequences: quoted values and JSON stay hidden as today; the line pass, the mid-line pass and the connection-string pass all get the exemption (all reach the unquoted branch). Strong names (`STORAGE_KEY`, `session`) unchanged (they also need `strongValue`, which these never pass). No name condition: the janitor names are not known; an optional name gate (`_ms`, `_bar`, `_epsilon`) would narrow further but is not proposed without the names.
Implementation constraint: flat character classes plus `split`, no repeated group holding a quantifier (skillaudit REGEX_DOS, see the WHY above `isLowercaseSlug`); `Object.is` on compares (UBS).

"Significant digits" = the digits with `_` and `.` removed, then leading and trailing zeros removed. `1_000_000` -> 1; `3_600_000` -> 36; `0.000001` -> 1; `86_400` -> 864; `48_219` -> 48219.

### N1 grouped integer (covers J1, J2, J3 when they have at most 3 significant digits)
- charset `[0-9_]`, whole value length <= 9, at least one `_`;
- groups split on `_`: first 1-3 digits, every later group exactly 3 digits (no empty group);
- significant digits <= 3.
- Why no PIN / account / key: a 4+ digit PIN or an 8-12 digit account number has >= 4 significant digits unless it ends in zeros; length <= 9 caps the value at 7 digits; an encoded key cannot fit in 3 significant digits. Neighbours that stay hidden: `48_219` (5 sig), `482_193` (6), `4_821_937` (7), `4_821_000` (4), any 8-12 digit grouping (over length), a round `1_000_000_000` (13 chars).
- Residual false negative: a PIN ending in zeros written grouped (`480_000`); bare (`480000`) it is visible today anyway (gap G-a).

### N2 one-dot decimal (covers J5; J4 only if it has at most 3 significant digits, Q1)
- charset `[0-9_.]`, exactly one `.`, length <= 9;
- whole part 1-3 plain digits or an N1-shaped grouping; fraction 1-6 digits;
- significant digits <= 3.
- Stay hidden: `4.821937` (7 sig), `4821.937650` and `48219376.50` (11 chars), `1_234.567` (7 sig), `4_821_937.650` (13). The rejected janitor bound "one-dot numeric up to 11 chars" is not used: cap 9 and 3 significant digits.

### N3 product of two runs (covers J6)
- charset `[0-9*]`, exactly one `*` (two operands), length <= 9;
- each operand 1-4 digits, no leading zero, at most 2 significant digits (trailing zeros stripped): `60`, `1000`, `24`, `3600` pass; `2193`, `4821` do not.
- `/` and `%` not admitted (the janitor shape is `*` only; `%` is the URL-escape sign, `/` a path and base64 sign).
- Stay hidden: `4821*9376`, `48*2193`, `48/2193`, `48%2193`, every chain of 3+ operands (`7*24*3600` too; the owner may raise the cap to 3 with a test).
- Residual: `4800*2100` (9 chars) becomes visible and spells 4 digits; no real PIN format is a product. `48*21` (5 chars) is visible today anyway (gap G-b).

### G1 bar of one or two block glyphs (covers the 1- and 2-glyph bar shapes)
- every char in Block Elements U+2580-U+259F; length 2-64;
- at most 2 distinct glyphs and at most ONE change point (`A...AB...B`): a filled part then an empty part.
- Information: glyph pair (32x31) and change position (<= 64), about 16 bits, no free order, so it cannot carry bytes. A two-glyph value in any other order (binary encoding: alternating, 2+ changes) stays hidden at 16 and 64 chars.
- Braille U+2800-U+28FF: never exempt (one glyph = one byte).

### G2 the ascending eighth-block ramp (covers J7 ONLY if J7 is this ramp, Q2)
- the exact sequence U+2581..U+2588 in ascending order, repeated whole 1-4 times (8-32 chars), nothing else.
- Goes beyond the owner example bound ("one or two distinct glyphs repeated"): 8 distinct glyphs. Justification: the sequence is fixed, the only free choice is the repeat count (2 bits). If the owner keeps the 1-2 glyph bound, drop G2 and J7 stays hidden.
- Stay hidden: 8 distinct glyphs in another order, a descending ramp, 5 repeats (40 chars), a ramp with one glyph swapped, 16 arbitrary glyphs of the 32.

### Variant A (wider, not recommended)
Same structures, bound "total digits <= 7" instead of "significant digits <= 3 (<= 2 per operand)". Argument for: the same digits bare are already visible (`\d{1,7}`), so A adds no digit-content class. Against: it lets a 5-7 digit PIN written `48_219`, `4.821937` or `48*2193` through, so it fails the issue text "cannot hide a PIN".

## 4. Janitor shapes that cannot be exempted safely (stay hidden)
- Digit-only 8-12 digits in groups of three, any value (account-number shape).
- Any one-dot value over 9 chars or with >= 4 significant digits.
- Any operand chain of 3+ operands, any `/` or `%` join, any operand with >= 3 significant digits.
- Any glyph value of 3+ distinct glyphs other than the exact G2 ramp; any 2-glyph value with 2+ change points; anything with braille.
- J4 (grouped whole + 3-digit fraction) when it has >= 4 significant digits (Q1); J7 when it is not the ascending ramp (Q2); J1-J3 constants with >= 4 significant digits (Q3).

## 5. Interaction with issue 17 `alreadyMasked` (VERIFIED by reading patterns.ts L133-144; bullets by probe)
- `MASK_RUN` = U+2026 runs, 3+ dots, 3+ stars, 4+ x, 4+ X, 3+ U+2022. N1-N3 admit at most one `.` and one `*`, never a run; G1/G2 use U+2580-U+259F only, disjoint from U+2022. No value is judged by both: no interaction.
- `alreadyMasked` runs first in `looksSecret`; a bar of bullets (16 x U+2022) is already visible through it today (probe2). A mixed bullet and block bar is covered by neither.
- A value holding a marker is re-judged on the rest, so a numeric rest after a hidden token would be judged by N1-N3 too (UNVERIFIED corner; one test).

## 6. Tests (new file `core/tests/numeric-glyph-exemption.test.ts`; fakes assembled from parts, boolean assertions, no value printed)
Left (each fails when its rule is removed), over env / yaml / ts / py / mid-line forms:
- `N1 a grouped integer of at most 3 significant digits is left: 1+3+3, 3+3 and 2+3 groups`
- `N2 a decimal of at most 3 significant digits is left: an epsilon and a grouped whole part with a 3-digit fraction`
- `N3 a product of two runs of at most 2 significant digits each is left`
- `G1 a bar of one glyph, or of two glyphs with one change, is left`
- `G2 the ascending eighth-block ramp repeated 1 to 4 times is left`
Still hidden (each fails when its bound is widened):
- `digit-only 8 to 12 digits in groups of three stays hidden` (every count 8..12, non-round)
- `a grouped integer with 4 or more significant digits stays hidden` (`4_821_000`, `48_219`, `4_821_937`)
- `a round grouped integer over 9 characters stays hidden`
- `a one-dot value with 4 or more significant digits, or over 9 characters, stays hidden` (4.6, 8.2, 1.6 non-round)
- `an operand chain of 3 or more stays hidden`; `an operand with 3 or more significant digits stays hidden`; `a join by / or % stays hidden`
- `braille of 16, 64 and 256 glyphs stays hidden` (1-15: gap G-c, separate card or KNOWN MISS test)
- `two block glyphs with 2 or more changes stay hidden` (16 and 64); `three distinct block glyphs stay hidden`; `a bar of 65 glyphs stays hidden`
- `a ramp out of order, descending, or repeated 5 times stays hidden`
- `the exempt shapes stay hidden when quoted or in JSON`
- `a strong name still needs a key-shaped value` (pin of unchanged behaviour)
- `a numeric rest next to a marker is judged like the bare rest` (section 5 corner)

## 7. Mutation check (scripted in reports_dev, single test file run, never the suite)
Each mutant must turn at least one test red; a survivor means a missing test:
remove the `isPlainNumber` call; remove the `isBarGlyphs` call; sig <= 3 -> <= 4; length 9 -> 10; N3 operands 2 -> 3; admit `/`; operand sig <= 2 -> <= 3; G1 distinct 2 -> 3; G1 changes 1 -> 2; G1 length 64 -> 65; G2 repeats 4 -> 5; G2 any order; add U+2800-U+28FF to the glyph range; move the exemption above the `isQuoted` line.

## 8. Open questions (janitor: shapes only, no values; owner: bounds)
- Q1 (janitor): how many significant digits does J4 have? Over 3 -> stays hidden under B.
- Q2 (janitor): are the 8 J7 glyphs U+2581..U+2588 in ascending order? If not, J7 stays hidden.
- Q3 (janitor): does any J1-J3 constant have more than 3 significant digits?
- Q4 (owner): N3 cap 2 operands, or 3 (`7*24*3600`)? G2 accepted beyond the 1-2 glyph example? Gap G-c (short braille) as its own card?
