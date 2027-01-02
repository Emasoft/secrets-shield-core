# Increment 1: secret-name gate and mid-line assignment pass

Owners: janitor TRDD-0UVFDPQP (plan step 2), janitor issue 383, secrets-shield-core issue 7. Base: v0.1.2 (52f5c35). File: core/patterns.ts. In regexes below, \x27 is the single quote and \x60 the backtick.

## A. Name gate (near SECRET_NAME, isSecretName, isStrongName)

A1. GLUED_SECRET_NAME = /[a-z0-9](password|passwd|passphrase)$/ on snakeName(name): a secret name (still subject to NOT_SECRET_NAME). Hides PGPASSWORD, MYSQLPASSWORD, newpassword. WHY: PGPASSWORD stayed visible even as a whole line (core issue 7, comment 1).
A2. EXTRA_SECRET_NAME = /^(sshpass|rediscli_auth)$/ on snakeName(name): documented password variables with no secret word (sshpass -e reads SSHPASS; redis-cli reads REDISCLI_AUTH).
A3. Strong names gain exactly session, sessionid, sessid (regex /^(session|sessionid|sessid)$/ on snakeName): a bare session=<v> is hidden only when strongValue(value) holds, like STORAGE_KEY. WHY: session=<44 base64> stayed visible (issue 7), but SESSION=dev or session=1 must not be hidden.
A4. isStrongName must stay "secret only through a strong name": true when the strong regexes match and none of SECRET_NAME, GLUED_SECRET_NAME, EXTRA_SECRET_NAME does.

## B. New pass redactInlineAssignments(text, hits, found)

Placement: in redactInto after redactConnectionStrings and before the jwtWide applyRule. The line `out = applyRule(out, jwtWide, hits, found)` must stay the LAST `out =` statement of redactInto (pinned by janitor tests/test_secret_shield_jwtwide_last_pass.py). Kind: assignment (hits.assignment += 1; found.set(value, "assignment") when propagates(value)). Replace only the value with mark("assignment"); keep name, separator and quotes.

B1. name=value and name: value.
- Boundary before the name: start of text, a line break, whitespace, or one of ; | ( { [ , and the three quote characters. Write it as a negative lookbehind: (?<![^\s;|({\[,"\x27\x60]). NOT after & ? / . - $ : = @ # (& and ? are URL query context, increment 2).
- Name: [A-Za-z_][A-Za-z0-9_.-]*
- Separator: "=" with no whitespace on either side, or ":" followed by zero or more spaces or tabs.
- Value, one of: a double-quoted run "([^"\\\r\n]+)" ; the same with \x27 ; the same with \x60 ; or unquoted ([^\s"\x27\x60\;&|<>(){}\[\],#]+). A quote that is not closed before a backslash, a line end or the end of text: no match.
B2. Long CLI flags --<name>=<value> and --<name> <value> (one or more spaces or tabs). The -- sits at start, after whitespace or after a quote; name [A-Za-z][A-Za-z0-9_-]*; value grammar as B1; in the space form the value must not start with "-".
B3. Quoted bearer value: \bBearer[ \t]+(["\x27])([A-Za-z0-9._~+/=-]{16,})\1 hides group 2 as kind bearer-token (skip if it already holds a marker).

Gates for B1 and B2, in this order (one shared helper):
1. isSecretName(name), else leave the text.
2. A value starting with = > ~ or : is left (==, =>, =~, :=, ::).
3. An unquoted value immediately followed by ( or [ is left (a call or an index: token=fetchToken2(x)).
4. An unquoted value matching ^[A-Za-z_][A-Za-z0-9_]*$ with no digit is left (an identifier: f(password=some_long_identifier)).
5. looksSecret(value, quoted), else left.
6. isStrongName(name) and not strongValue(value): left.
Every new function and constant carries a WHY comment citing TRDD-0UVFDPQP or core issue 7.

## C. Regex shape and time

- No quantified group that contains a quantifier (the CPV skillaudit REGEX_DOS rule blocks the release of every plugin that vendors this core). No leading (?i).
- Add timing tests with measureLinear from core/tests/load/timing (copy how patterns.test.ts uses it): failing tails at 32 KB and 256 KB of: "a" repeated; password=" then "a" repeated (unclosed quote); "--password " repeated; "x password=" repeated; "\"a" repeated. Assert redact() under 100 ms at 256 KB and the 256K/32K ratio at most 12.

## D. Tests (core/tests/patterns.test.ts unless named). Build every fake value at run time with fake(), hex() or j(); never write a whole secret-looking literal.

Positive, exact output (redact(x).text equals x with the value replaced by mark(kind)):
- the 8 shapes of the KNOWN DEFECT TRDD-0UVFDPQP test (core/tests/known-misses.test.ts:429-444);
- mysql -u root --password=<pw> app ; mysql -u root --password <pw> app ; mysql -u root --password <16 chars, single-quoted> app ; tool --api-key=<hex32> run ; tool --token <hex32> run ; tool --secret <36 base64> run ; cd app; DB_PASSWORD=<pw> npm start ; echo user=bob password=<pw> ; password=<pw> end ;
- PGPASSWORD=<pw> psql -h db app ; PGPASSWORD=<pw> as a whole line ; export PGPASSWORD=<pw> ; the JSON pair {"PGPASSWORD": "<pw>"} ; SSHPASS=<pw> sshpass -e ssh host ;
- echo "db: {user: app, password: <pw>}" > cfg.yml ; curl -H "X-Api-Key: <hex32>" https://api.example.com ;
- session=<44-char strong base64> as a whole line is hidden; session=abc123def456 stays visible ;
- Authorization: Bearer "<36 base64>" hidden as bearer-token.
<pw> is a 14-character letters-and-digits value from fake().
Negatives, exact output unchanged: f(password=some_long_identifier) ; token=fetchToken2(x) ; if password == secretValue1 ; password: string ; x.password = <pw> (spaced = mid-line) ; --password ; --password -v ; --token $TOKEN ; password=${DB_PASS} ; max_tokens=4096 ; tokenizer=abc123def ; --password=changeme ; session=default ; SESSION_DRIVER=redis.
Known misses:
- Move the 8 shapes of the KNOWN DEFECT TRDD-0UVFDPQP test to positive tests, delete that test, and delete the entry assignment-after-text-on-the-same-line of KNOWN-MISSES.md in the same change.
- Add KNOWN-MISSES.md entries, each with a KNOWN MISS test whose title matches the heading (format: the header of KNOWN-MISSES.md; Card: TRDD-0UVFDPQP; Reason kind c): inline-value-cut-at-terminator (an unquoted mid-line value ends at the first whitespace, quote, backslash or one of ; & | < > ( ) { } [ ] , #, so a value holding one is hidden only up to it, or not at all when that prefix fails looksSecret); inline-identifier-without-digit (gate 4); inline-spaced-equals (a mid-line name = value with spaces around = is code, not read).
- Red tests: run every test file of core/tests and scan/tests, one file per command. Label each test that turns red in the report as "pinned miss now fixed" (update it to the new truth, with a comment naming TRDD-0UVFDPQP) or "regression" (fix the code, never the test). Never change an assertion without one of the two labels. Pinned whole cells of core/tests/json-line.test.ts are expected to change.

## Amendments after review (2026-11-29)

1. Propagation: a value that the mid-line pass (B1/B2) hides and that matches ^[A-Za-z_][A-Za-z0-9_]*$ (identifier-shaped, even with a digit) is counted and hidden but NEVER added to `found`. WHY: propagation would hide every copy of a code identifier such as item2Token across the whole text.
2. Path gate, new gate 4b for B1 and B2: leave a value that starts with / or ~ or . , or that holds / and ends in an extension (\.[A-Za-z0-9]{1,8}$). Leave flags whose name ends in _stdin or -stdin (--password-stdin) and flags starting with --no- (--no-password). Negative tests: --private-key ~/.ssh/id_ed25519 ; --tls-private-key /etc/x/key2.pem ; --secret ./secret2.txt ; --password-stdin registry.example.com ; --no-password host1.
3. Marker guard: B1, B2 and B3 leave any value that contains a marker (test value.replace(MARKS, "") !== value, never MARKS.test()), like redactConnectionStrings does. Test: password="xyzabc12" followed by a JWT-hidden marker inside the quotes keeps its jwt kind and count. (B3 needs no code: its value class holds no [.)
4. EXTRA_SECRET_NAME is tested on the RAW name, exact upper case: /^(SSHPASS|REDISCLI_AUTH)$/. WHY: the JSON pair "sshpass": "1.10-1" (a package version) must stay visible. Negative test added.
5. The spec negative "x.password = <pw>" is removed: as a whole line the existing line pass hides it, which is correct and stays. A real secret-shaped value is never a plain negative: the mid-line spaced form (if ok: x.password = <pw>) is only in the KNOWN MISS test inline-spaced-equals.
6. Timing tests: the host load average was above 150 when this was decided. If a timing test fails, rerun it later; never loosen a threshold or change code to pass a timing test. The load average (sysctl -n vm.loadavg) is reported next to every timing number.
