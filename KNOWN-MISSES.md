# Known misses of the secret shield

These are the secrets the shield knowingly does not hide today. Each entry is pinned by a test that asserts today's miss, so fixing a miss turns its test red. Measured 2026-11-04 at b39e8a8a, Bun 1.3.14; the tests also run in an embedded bun runner.

Admission rule. An entry needs one reason: (a) a standalone rule for the form would hide ordinary text, with the measured false-positive count; (b) no source was found for the form, saying what was searched; (c) a bound kept for a reason named in the entry: a documented size cap, a false-positive trade-off cited at file:line, a deliberate scope of known-secret propagation, or a measured platform constraint; (d) an open defect with its own card and a known-defect test. Entries of kind (d) are open defects, not accepted misses. Precedence: (b) applies only to an undocumented form; a documented form that can be fixed without hiding ordinary text is backlog on TRDD-Q6LPJTPO and never an entry.

Enforcement. The tests run with `bun test`, with the rest of the suite. tools/tests/known-misses-list.test.ts checks the list against them by name: each entry has the lines of the format and a Test line, a test with exactly that title exists, and each test titled KNOWN MISS or KNOWN DEFECT has its entry. (Until 2026-12-23 this paragraph named a check of the repository of the first consumer, where the core came from; this repository never had it.)

Entry format. One second-level heading per entry, the heading being the slug, followed by the lines Reason, Shape, Hidden instead, Card and Test. When a miss is fixed, turn its test into a positive test and delete its entry in the same commit.

## standalone-github-legacy-40hex

Reason: (a) a standalone rule for 40 lowercase hex characters between word edges matched 20 of 20 recent git commit hashes and 1 of the 6 lines in the measurement's copy of the false-positive corpus, so it would hide every commit hash.
Shape: 40 lowercase hex characters (digits and the letters a to f), with no name before them.
Hidden instead: The same 40 characters after GITHUB_TOKEN=, in a JSON pair, after Authorization: token, and as the password of an x-access-token URL.
Card: none
Test: KNOWN MISS standalone-github-legacy-40hex: a bare 40-hex legacy GitHub token is not hidden, the same token after its name is

## standalone-aws-secret-40

Reason: (a) a standalone rule for 40 characters of letters, digits, slash and plus, not inside a longer run, matched 20 of 20 recent git commit hashes and 1 of the 6 lines in the measurement's copy of the false-positive corpus.
Shape: 40 characters of letters, digits, slash and plus, with no name before them.
Hidden instead: The same 40 characters after aws_secret_access_key= (also upper case, with spaces around the equals sign, after a colon, and as a SecretAccessKey JSON pair).
Card: none
Test: KNOWN MISS standalone-aws-secret-40: a bare 40-character AWS secret access key is not hidden, the same key after its name is

## standalone-aws-session-token

Reason: (b) no documented leading shape was found in the four vendored gitleaks copies or in the corpus (7 corpus lines about an AWS session token gave a character class, no literal start); AWS documentation was not searched.
Shape: 356 characters of letters, digits, slash and plus, with no leading literal. The test pins that alphabet and at least 100 characters, not the exact length.
Hidden instead: The same token after aws_session_token=, AWS_SESSION_TOKEN=, in an export, as a SessionToken JSON pair, and after X-Amz-Security-Token:.
Card: none
Test: KNOWN MISS standalone-aws-session-token: a bare AWS session token with no leading shape is not hidden, the same token after its name is

## standalone-google-client-secret-without-prefix

Reason: (a) and (b). (a) a standalone rule would match ordinary text: 6860 runs of exactly 24 characters of letters, digits, hyphen and underscore, not inside a longer run of those characters, occur in 2612 tracked files read in the repository of a consumer (2613 listed by git ls-files after excluding the tests of the shield and one file of made-up secrets, 1 binary file skipped), counted 2026-11-04 at 5ef604a1. (b) the 24-character length is the measurement's choice and is undocumented.
Shape: 24 characters of letters, digits, hyphen and underscore, with no GOCSPX- start. The test pins that alphabet and at least 20 characters (the floor of the rule for the prefixed form).
Hidden instead: The same value with the GOCSPX- start (hidden with the google-oauth-client-secret marker) and after client_secret=.
Card: none
Test: KNOWN MISS standalone-google-client-secret-without-prefix: a bare 24-character Google client secret without its prefix is not hidden, with the prefix it is

## google-refresh-legacy-single-slash

Reason: (b) the form 1/ followed by the token was not found in the corpus (0 hits for the shape); Google documentation was not searched.
Shape: 1/ followed by 45 characters of letters, digits, hyphen and underscore.
Hidden instead: The same 45 characters after the current start 1//0 (hidden with the google-oauth-refresh-token marker), and after refresh_token=.
Card: none
Test: KNOWN MISS google-refresh-legacy-single-slash: a legacy Google refresh token starting 1/ is not hidden, with the current 1//0 start it is

## google-access-over-2048

Reason: (c) Google documents a 2048-byte cap for an access token (https://developers.google.com/identity/protocols/oauth2, section "Token size"); the rule bounds the first segment at 2048 (core/rules/cloud.ts:15-16), and the part past the bound stays visible.
Shape: ya29. followed by 2100 characters in the first segment: the first 2048 are hidden, the last 52 stay visible.
Hidden instead: The same value after access_token= is hidden whole.
Card: none
Test: KNOWN MISS google-access-over-2048: the part of a Google access token past its 2048-character first segment stays visible

## google-access-dotted-segment-over-512

Reason: (b) the dotted form of an access token is undocumented; the 512-character bound per dotted segment and the limit of four dotted segments are copied from veil (core/rules/cloud.ts:15-16).
Shape: ya29., a 30-character first segment, a dot and a dotted segment of 600 characters: the first 512 of it are hidden, the last 88 stay visible.
Hidden instead: The same value after access_token= is hidden whole.
Card: none
Test: KNOWN MISS google-access-dotted-segment-over-512: the part of a dotted Google access token segment past 512 characters stays visible

## google-access-more-than-four-dotted-segments

Reason: (b) the dotted form of an access token is undocumented; the limit of four dotted segments is copied from veil (core/rules/cloud.ts:15-16).
Shape: ya29., a 30-character first segment and five dotted segments of 20 characters: the fifth, with its dot (21 characters), stays visible.
Hidden instead: The same value after access_token= is hidden whole.
Card: none
Test: KNOWN MISS google-access-more-than-four-dotted-segments: the fifth dotted segment of a Google access token stays visible

## google-refresh-over-512

Reason: (c) Google documents a 512-byte cap for a refresh token (https://developers.google.com/identity/protocols/oauth2, section "Token size"); the rule bounds the token at 512 characters (core/rules/cloud.ts:17-18), and the part past the bound stays visible.
Shape: 1//0 followed by 600 characters: the first 512 are hidden, the last 88 stay visible.
Hidden instead: The same value after refresh_token= is hidden whole.
Card: none
Test: KNOWN MISS google-refresh-over-512: the part of a Google refresh token past 512 characters stays visible

## google-refresh-after-plus

Reason: (c) a false-positive trade-off, stated in core/rules/cloud.ts:17: the rule does not match a start 1//0 right after a plus sign, which "makes a refresh-token match splitting an AWS SessionToken, or another base64 value a later rule hides whole, rare (about 2e-8 per value, estimated) instead of removing it"; the same comment says "A real refresh token right after '+' is not hidden."
Shape: A plus sign directly before 1//0 and 50 characters of letters, digits, hyphen and underscore.
Hidden instead: The same value without the plus sign (hidden with the google-oauth-refresh-token marker) and after refresh_token=.
Card: none
Test: KNOWN MISS google-refresh-after-plus: a Google refresh token right after a plus sign is not hidden, without the plus it is

## name-ending-in-name

Reason: (c) patterns.ts:96 (the list of names that are about a secret, not the secret): a key name that ends in name holds a name, so myTokenName=<value> stays visible.
Shape: myTokenName=<18 characters of letters and digits>, also with a colon and quotes.
Hidden instead: The same value after password= and after my_token=.
Card: none
Test: KNOWN MISS name-ending-in-name: the value of a key whose name ends in name stays visible, the same value after password= is hidden

## weak-word-value

Reason: (c) patterns.ts:138, the last check of looksSecret for an unquoted value: it is hidden only when it has at least 6 characters with a digit, or at least 16 characters. The assignment pass calls it for password=<v> (patterns.ts:233; the JSON pass calls it at patterns.ts:244). No comment states why; inferred reason: code like password=required would be hidden. Given up: a real weak password after a secret name stays visible.
Shape: password=<one lowercase word of 11 letters, no digit, under 16 characters>, unquoted, also with a colon.
Hidden instead: The same word as an unspaced Password= pair between two other settings of a semicolon-delimited connection string, and the same word plus one digit after password= (at least 6 characters with a digit).
Card: none
Test: KNOWN MISS weak-word-value: a lowercase word of under 16 characters with no digit after password= stays visible, in a connection string it is hidden

## unquoted-dotted-identifier

Reason: (c) patterns.ts:135-137. An unquoted value shaped like a dotted identifier is read as a code expression (the comment at :135 names `self.token`), so password=<a dotted identifier> is not hidden. The documented dotted token forms (a JWT; a Google ya29. access token whose first segment meets the rule's 20-character floor, rules/cloud.ts:16, while a shorter one is on the TRDD-Q6LPJTPO backlog) are hidden first by their own token rules, which run before the assignment pass (redactInto, patterns.ts:303 token rules, :305 assignments).
Shape: password= followed by an unquoted dotted identifier of 21 characters (two segments of 10 letters joined by a dot).
Hidden instead: The same value in quotes, and an unquoted fake JWT after password=.
Card: none
Test: KNOWN MISS unquoted-dotted-identifier: an unquoted dotted identifier after password= stays visible, quoted it is hidden, an unquoted JWT is hidden

## prop-separate-call

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): no state is kept between calls, so a copy in a second call is not known.
Shape: API_KEY=<24 characters of letters and digits> in one call, then echo of the value in a second call.
Hidden instead: The same copy in the same call as the definition.
Card: none
Test: KNOWN MISS prop-separate-call: a secret hidden in one call stays visible when a second call copies it

## prop-split-copy

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): a copy split by a line break is not rejoined.
Shape: API_KEY=<24 characters>, then the value cut after 12 characters by a line break.
Hidden instead: An intact copy in the same call.
Card: none
Test: KNOWN MISS prop-split-copy: a copy of a hidden secret cut by a line break stays visible, an intact copy is hidden

## prop-truncated-copy

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): a truncated copy is shorter than the found value, so it does not contain it.
Shape: API_KEY=<24 characters>, then its first 16 characters followed by three dots, or three dots followed by its last 16.
Hidden instead: An intact copy in the same call.
Card: none
Test: KNOWN MISS prop-truncated-copy: the head or the tail of a hidden secret shown with dots stays visible, an intact copy is hidden

## prop-base64-form

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): base64 is not decoded, so the encoded form is not derived from the found value.
Shape: API_KEY=<24 characters>, then the base64 form of the value, or of user: followed by the value (a Basic auth payload).
Hidden instead: An intact copy in the same call.
Card: none
Test: KNOWN MISS prop-base64-form: the base64 form of a hidden secret, alone or after user:, stays visible, an intact copy is hidden

## prop-json-decoded-form

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): the decoded form of an escaped value is not derived (the comment at patterns.ts:310-320 lists it among the known misses).
Shape: A JSON password pair whose value holds an escaped quote, newline or unicode character, then the decoded value on a later line.
Hidden instead: The escaped form copied on a later line.
Card: none
Test: KNOWN MISS prop-json-decoded-form: the decoded form of a hidden JSON value with an escape stays visible, the escaped copy is hidden

## prop-overlap

Reason: (c) deliberate scope of known-secret propagation (TRDD-Q6LPJTPO acceptance item on known-secret propagation): overlapping found values are not merged.
Shape: Two found values of 24 characters that share 12 characters (API_KEY=<A> and DB_PASSWORD=<B>), then a text made of the unshared start of A, the shared part and the unshared end of B: the end of B stays visible.
Hidden instead: An intact copy of A in the same call.
Card: none
Test: KNOWN MISS prop-overlap: the part of a text that only the second of two overlapping hidden values covers stays visible

## prop-refused-shapes

Reason: (c) propagates() at patterns.ts:148-165 refuses these shapes so that names, paths, slugs, emails and host:port are not hidden as secrets (comment at patterns.ts:141-147). Each is hidden at its defining line by the passes that found it (the last two only when quoted); only copies are not hidden. Only refusals that can refuse a real credential are listed; the marker, placeholder and repeated-character refusals are not.
Shape: Twelve shapes: a lowercase-word slug (four words of 8 letters joined by hyphens); a letters-only identifier of 20 letters; an email-shaped value; a host:port-shaped value (10 characters, a colon, 5 digits); base64-like with a slash and no digit; base64-like with a leading slash; a value containing ://; 16 digits; a value of 8 characters (under 10); a dotted domain-like value; a dotted identifier (two words of 10 letters); a value of 13 characters with no letter-digit pair (under 16). The last two are hidden at their defining line only when quoted. Unquoted, the defining line itself stays visible: the dotted identifier is entry unquoted-dotted-identifier; the 13-character value, with no digit and under 16 characters (patterns.ts:138), is on the TRDD-Q6LPJTPO backlog.
Hidden instead: The defining line alone, for each shape; for the last two, only when quoted.
Card: none
Test: KNOWN MISS prop-refused-shapes: a copy of a hidden value of a shape the propagation refuses stays visible, the definition line is hidden

## deep-nesting-over-12

Reason: (d) an open defect: patterns.ts:366-370 leaves JSON nodes deeper than 12 levels as they are.
Shape: A GitHub-style token in a string of an object nested 13 levels below the root.
Hidden instead: The same token at 12 levels.
Card: TRDD-UBWU9AQC
Test: KNOWN DEFECT TRDD-UBWU9AQC deep-nesting-over-12: a token in a JSON value nested 13 levels deep is not hidden, at 12 levels it is

## nontext-blocks

Reason: (d) an open defect: patterns.ts:402-416 (mapBlockTexts) walks only text blocks and the content of tool_result blocks.
Shape: A GitHub-style token in a tool_use input block, and in a thinking block. A tool_result image part is not covered by the test.
Hidden instead: The same token in a text block.
Card: TRDD-0VOXC39W
Test: KNOWN DEFECT TRDD-0VOXC39W nontext-blocks: a token in a tool_use input or a thinking block is not hidden, in a text block it is

## gitlab-body-under-20-chars

Reason: (c) a bound kept for a stated reason: the body floor of the 13 GitLab rules is 20 characters (core/rules/code-hosts.ts). GitLab documents no length; 20 is the shortest body of any GitLab rule in gitleaks v8.30.1 (gitlab.go), and a prefix followed by fewer characters reads as a name or a placeholder.
Shape: A GitLab prefix (glpat-) followed by 19 characters of letters, digits, underscore and hyphen.
Hidden instead: The same prefix followed by 20 characters (hidden with the gitlab-pat marker).
Card: none
Test: KNOWN MISS gitlab-body-under-20-chars: a GitLab prefix followed by a 19-character body is not hidden, with 20 characters it is

## gitlab-legacy-unprefixed-token

Reason: (b) no source was found for the form: GitLab tokens issued before the prefixes existed have no leading literal and no published shape (searched: docs.gitlab.com/security/tokens, which lists only the prefixed forms, and the 15 gitlab rules of gitleaks v8.30.1 gitlab.go, each of which needs a prefix or a cookie name). A standalone rule for 20 letters and digits would hide ordinary identifiers.
Shape: 20 characters of letters and digits, with no name and no prefix before them.
Hidden instead: The same 20 characters after GITLAB_TOKEN= (hidden by the assignment pass, because the name says secret).
Card: none
Test: KNOWN MISS gitlab-legacy-unprefixed-token: a bare 20-character legacy GitLab token is not hidden, after GITLAB_TOKEN= it is

## gitlab-session-cookie-under-16-chars

Reason: (c) a bound kept for a stated reason: the value floor of the GitLab session cookie rule is 16 characters (core/rules/code-hosts.ts). A GitLab session value is a 32-character Rack public id (cache_store.rb and abstract_store.rb, SecureRandom.hex(16)); 16 characters are 64 bits of it, and a shorter run after the name reads more often as a flag, a number or a placeholder than as a cut cookie.
Shape: _gitlab_session= followed by 15 characters of letters and digits.
Hidden instead: The same name followed by 16 characters (hidden with the gitlab-session-cookie marker).
Card: none
Test: KNOWN MISS gitlab-session-cookie-under-16-chars: a session cookie cut to 15 characters is not hidden, with 16 characters it is

## gitlab-session-cookie-value-with-delimiter

Reason: (c) a bound kept for a stated reason: an unquoted session cookie value stops at a semicolon, an ampersand, a comma, a percent sign, whitespace, a quote, a backtick or a backslash (core/rules/code-hosts.ts). GitLab session values are hex with an optional hyphenated prefix and never hold one of those, so stopping there keeps the text after a URL query ampersand or a log-line comma visible; a value that did hold an ampersand or a comma would be hidden only up to it.
Shape: _gitlab_session= followed by 20 characters of letters and digits, an ampersand and 20 more.
Hidden instead: The same value without the ampersand (hidden whole).
Card: none
Test: KNOWN MISS gitlab-session-cookie-value-with-delimiter: the part of a session cookie value after an ampersand is not hidden, a value without one is

## gitlab-session-cookie-fields-beyond-span

Reason: (c) a bound kept for a stated reason: the value pass reads a window of 512 characters on each side of the name (core/patterns.ts redactGitlabSessionWindows) and stops at a semicolon, an opening brace or a closing brace, because those end the cookie or the object that holds the name, and going past them would hide the value of another cookie or object. The widest real export read (a Chrome extension cookies.Cookie object, pretty-printed) puts about 150 characters between name and value. The name-first and value-first rules keep their own 400-character span for values that are not 32 hex.
Shape: A JSON object with the fields name (_gitlab_session), then 480 characters of other fields, then value (32 hex characters); or a nested object between the name and the value.
Hidden instead: The same object with 440 characters of other fields between the name and the value, and no brace or semicolon between them (hidden with the gitlab-session-cookie marker).
Card: none
Test: KNOWN MISS gitlab-session-cookie-fields-beyond-span: a session cookie value more than 512 characters from the name, or past a closing brace, is not hidden; within 512 characters it is

## gitlab-session-cookie-double-url-encoded

Reason: (c) a bound kept for a stated reason: only one level of URL-encoding is read between the name and the value (%3D and %3A) and around a quote (%22, %27); a second level (%253D) is not (core/rules/code-hosts.ts).
Shape: _gitlab_session%253D followed by a 32-character value.
Hidden instead: The same value after _gitlab_session%3D (hidden with the gitlab-session-cookie marker).
Card: none
Test: KNOWN MISS gitlab-session-cookie-double-url-encoded: a session cookie value after a double-URL-encoded equals sign is not hidden, after a single-encoded one it is

## gitlab-session-cookie-split-across-line-wrap

Reason: (c) a bound kept for a stated reason: the value pass needs 32 unbroken lowercase hex characters (core/patterns.ts redactGitlabSessionWindows), and a part of 12 hex characters after a line break cannot be told from a word, a number or a hash fragment, so no part of a broken value is taken on its own. The first part, when it has 16 or more characters, is hidden by the name-first rule.
Shape: _gitlab_session= followed by 20 hex characters, a line break and the remaining 12 hex characters.
Hidden instead: The same value without the line break (hidden whole with the gitlab-session-cookie marker).
Card: none
Test: KNOWN MISS gitlab-session-cookie-split-across-line-wrap: a session cookie value broken by a line wrap is hidden only in its first part, an unbroken value is hidden whole

## gitlab-session-cookie-uppercase-hex

Reason: (c) a bound kept for a stated reason: the value pass hides only lowercase hex, because Rails and Rack write the session id with SecureRandom.hex(16), which is lowercase (lib/gitlab/sessions/cache_store.rb, actionpack abstract_store.rb), and a pass that also took upper-case 32-hex runs near the name would hide upper-case hashes and GUIDs that are not session ids. The name-first rule still hides an upper-case value written right after the name (any 16 or more characters), so the miss is the forms only the value pass reads (a keyword argument, a nested value, a Ruby hash rocket).
Shape: create_cookie(name='_gitlab_session', value='...') with 32 upper-case hex characters as the value.
Hidden instead: The same call with the value in lower case (hidden with the gitlab-session-cookie marker).
Card: none
Test: KNOWN MISS gitlab-session-cookie-uppercase-hex: an upper-case 32-hex session cookie value in a keyword-argument form is not hidden, the same value in lower case is

## private-key-header-shapes

Reason: (c) a bound kept for a stated reason: the PEM header is one character class between lookarounds and "Keep that language exact: a wider header would take text the old pattern left alone, and its END could land inside another block and leave that block's tail visible" (core/rules/key-material.ts:5-14). The header accepts words each followed by one space and then PRIVATE KEY: it refuses a space right after BEGIN, a double space, and a word glued to PRIVATE. The shield test 'a header glued to PRIVATE whose END lies inside an RSA block' pins the glued case against a wider class.
Shape: a PEM block whose BEGIN header has a space right after BEGIN (two spaces), or a double space inside the header (RSA, two spaces, PRIVATE KEY), or a word glued to PRIVATE (XPRIVATE KEY), with a body and a matching END line. jr-redact hides all three (its header class is [A-Z ]*; run against the three shapes on 2026-11-14).
Hidden instead: the same block with a standard header (RSA PRIVATE KEY), hidden whole with the private-key marker.
Card: none
Test: KNOWN MISS private-key-header-shapes: a PEM header with a leading space, a double space or a word glued to PRIVATE is not hidden, a standard header is

## url-password-port-then-path

Reason: (a) a standalone rule for the form would hide ordinary text. core/patterns.ts reads a password of up to 5 digits followed by a slash, or by a question mark and a query holding an equals sign before the at-sign, as a port followed by a path or a query (`host:8080/pkg/@scope`, `localhost:3000?email=a@b`), and skips it. A scan of the shape scheme://user:<1 to 5 digits>/...@ matched 13 times in 75764 text files read (2656 tracked files in the repository of a consumer at fde4d89d, excluding the tests of the shield and reports, and 73108 files of a folder of third-party sources; files over 5 MB skipped), counted 2026-11-14: none is a credential: 10 are `@name/...` paths and 3 are placeholder or test strings. Existing tests pin the skip: 'a port followed by a path with an at-sign is not a password' and 'a password starting with digits then a slash is not hidden (known miss, kept)'.
Shape: scheme://user:<1 to 5 digits><slash or ?x=><password>@host, for example postgres://u:9/<password>@db/app. jr-redact hides it.
Hidden instead: the same password after 6 digits and a slash, or after a letter and a slash, hidden with the url-password marker.
Card: none
Test: KNOWN MISS url-password-port-then-path: a URL password starting with up to 5 digits and a slash or a query is read as a port and is not hidden, after 6 digits or a letter it is

## url-userinfo-quote-backtick-bracket

Reason: (c) a bound kept for a stated reason in part: a user part stops at a space, a colon, a slash, an at-sign, a quote, a backtick or an opening bracket (patterns.ts:62, NOT_USER; the bracket so that "a bracketed IPv6 host is never read as a user", patterns.ts:262-263, pinned by the test 'a bracketed IPv6 host is not read as a user'), and a password stops at a quote or a backtick (patterns.ts:63 and :76). No comment states why for the quote and the backtick; inferred reason: a quote or a backtick closes the string that holds a URL in code, JSON and Markdown, so a span never reads across one. Given up: a password or a user name that holds one of these characters is not hidden, and the pass hides nothing of that URL. The single quote is on the TRDD-Q6LPJTPO backlog, not here.
Shape: a URL whose password holds a double quote or a backtick, or whose user part holds a double quote, a backtick or an opening bracket (postgres://u:pa"ss<more>@host). jr-redact hides the password in each.
Hidden instead: the same URL with a plain password, hidden with the url-password marker.
Card: none
Test: KNOWN MISS url-userinfo-quote-backtick-bracket: a URL password holding a double quote or a backtick, or a user part holding a quote, a backtick or an opening bracket, is not hidden, a plain one is

## bearer-value-on-next-line

Reason: (a) the bare Bearer rule (core/rules/key-material.ts, bearerBare) takes only spaces and tabs between the word and the value, because a whitespace run that crossed a line break masked a path or a variable name at the start of the next line, and the found-value propagation then hid that name everywhere in the file. Measured 2026-11-16: 43 newline-crossing matches in the code tree and 0 in a folder of third-party sources; all 43 were one identifier after a blank line, 0 were real tokens.
Shape: the word Bearer, a line break (with or without further blank lines) or any other whitespace that is not a space or a tab (form feed, vertical tab, a non-breaking or Unicode space), then 8 or more characters of letters, digits and . _ ~ + / = - holding a digit.
Hidden instead: the same value after Bearer and a space or a tab on the same line, and after the Authorization header name and Bearer on one line (hidden with the bearer-token marker).
Card: none
Test: KNOWN MISS bearer-value-on-next-line: a token wrapped onto the next line after Bearer stays visible, on the same line it is hidden

## card-bare-run-17-to-19-without-card-word

Reason: (a) a standalone rule for a bare run of 17 to 19 digits that passes the issuer prefix and Luhn checks hid ordinary text: in the 2026-11-16 measurement of the card rule of an earlier report tool on 50,487 text files, 183 of its 240 hidden matches were runs of 17 to 19 digits and 180 of those were cargo build hashes, not cards (figures recorded in TRDD-L1I0FP5T). The shield's card pass (core/cards.ts) therefore asks for a card word before such a run.
Shape: one run of 17, 18 or 19 digits that starts with an issuer prefix (a Visa of 19 digits, or a Discover, JCB or Diners Club number of 17 to 19) and passes Luhn, with none of the words card, credit, debit, visa, mastercard or amex standing whole within the 32 characters before it on the same line.
Hidden instead: the same run with one of those words before it on the same line, and a 19-digit Visa written in the 4-4-4-4-3 grouping.
Card: none
Test: KNOWN MISS card-bare-run-17-to-19-without-card-word: a bare 17 to 19 digit card number with no card word near it is not hidden, with a card word it is

## card-non-standard-grouping

Reason: (a) the card rule of an earlier report tool took one space or dash between any two digits, and in the same measurement 2 of its 190 false matches were a process listing (pid, parent pid, elapsed time) read as one 14-digit number across three columns. The shield's card pass reads only the groupings 4-4-4-4, 4-6-5, 4-6-4 and 4-4-4-4-3, each with one separator kind throughout.
Shape: a card number whose digits are split by single spaces or dashes in any other grouping, for example 4-4-5 (a 13-digit Visa) or groups of 3 or 5, or by two kinds of separator, and that passes the issuer prefix and Luhn checks.
Hidden instead: the same number as one bare run of 13 to 16 digits, or in one of the four groupings.
Card: none
Test: KNOWN MISS card-non-standard-grouping: a card number grouped 4-4-5 is not hidden, in a standard grouping or as a bare run it is

## card-word-too-far-or-not-listed

Reason: (c) a bound kept for a stated reason: a bare run of 17 to 19 digits is hidden only when a card word stands near it, because the 180 cargo build hashes of the 2026-11-16 measurement had no such word (figures recorded in TRDD-L1I0FP5T). The word list is card, credit, debit, visa, mastercard and amex, each whole (no letter or digit touching it, except that a literal backslash escape, a backslash and n, r or t, before it counts as a boundary, as in a JSON or Python string dump), within the 32 characters before the run on the same line. A wider window or a longer list would admit more ordinary text near a hash.
Shape: a bare run of 17 to 19 digits that starts with an issuer prefix and passes Luhn, whose card word stands more than 32 characters before it, on an earlier line, inside a longer word (cardinal, discard, or the word with an n right before it and no backslash before that n), or is another word (payment, pan, ccn).
Hidden instead: the same run with one of the six words within 32 characters before it on the same line.
Card: none
Test: KNOWN MISS card-word-too-far-or-not-listed: a 19-digit card number with its card word 40 characters before it, or with a word that is not in the list, is not hidden, with the word within 32 characters it is

## card-after-digit-and-separator

Reason: (a) the card pass refuses a start that follows a digit and one space or dash, as the card rule of an earlier report tool did, so that the tail of a longer chain of digit groups is not read as a card; the 2 process-listing false matches of the 2026-11-16 measurement (pid, parent pid, elapsed time) were such chains. The cost is that a real card with a number or a date before it, one separator apart, is not hidden.
Shape: a digit group, one space or dash, then a card number (a bare run of 13 to 16 digits, or a grouped number), for example a number or a date before the card with one separator between them: 7777 then a space then a 16-digit card.
Hidden instead: the same card after a comma, a colon, a letter and a space, or at the start of the line.
Card: none
Test: KNOWN MISS card-after-digit-and-separator: a card number that follows a digit group and a separator is not hidden, on its own it is

## card-after-dot

Reason: (a) the digits after a decimal point are a float fraction, not a number of their own: 8 of the 190 false matches of the 2026-11-16 measurement were fractions printed by a probe. The pass refuses a start whose previous character is a dot, so a sentence that ends in a dot and runs straight into a card number, with no space, is not hidden either.
Shape: a dot, then at once a card number (a bare run of 13 to 19 digits or a grouped number), with no space after the dot.
Hidden instead: the same card after a space, a comma or any other character that is not a letter, a digit, an underscore or a dot.
Card: none
Test: KNOWN MISS card-after-dot: a card number right after a dot is not hidden, after a comma it is

## card-grouped-followed-by-two-groups

Reason: (a) a grouped card followed by the same separator, a group of 4 or more digits and then one more group is read as a longer grouped number (six groups of 4, or more), not as a card with something after it. The card rule of an earlier report tool refused any trailing separator and digit, and the 2 process-listing false matches of the 2026-11-16 measurement were chains of digit groups; the shield's card pass refuses only this longer shape. A card followed by one group of 4 (an expiry written as month and year with no slash), by a group of 1 to 3 digits (a CVV) or by a different separator is hidden and its tail stays visible.
Shape: a card number in one of the four groupings, with its separator, then a group of 4 or more digits, then the same separator and a digit, for example a 4-4-4-4 card followed by two more groups of 4.
Hidden instead: the same card followed by one group of 4 digits, by a CVV, or by an expiry with a slash.
Card: none
Test: KNOWN MISS card-grouped-followed-by-two-groups: a 4-4-4-4 card number followed by two more groups of 4 digits is not hidden, followed by one group it is

## card-glued-to-letter-or-underscore

Reason: (a) a run of digits that touches a letter or an underscore is part of a word or an identifier (a hash with a prefix, a build id, a file name), and the old rule's lookaround refused it for the same reason; the shield's card pass keeps that. The cost is a card with a letter or an underscore right before or after it, and the n of a JSON-escaped line break (a backslash and an n) right before a number.
Shape: a card number whose first digit follows a letter, a digit or an underscore, or whose last digit is followed by a letter or an underscore, for example 16 digits then the letter x, or the two characters backslash and n then 16 digits. More digits glued to it are card-glued-to-more-digits.
Hidden instead: the same card after or before a space, a comma, a colon, an equals sign or a quote.
Card: none
Test: KNOWN MISS card-glued-to-letter-or-underscore: a card number glued to a letter or an underscore, or after the n of a JSON-escaped line break, is not hidden, after a space it is

## card-glued-to-more-digits

Reason: (a) a longer run of digits is another number (an order id, a tracking number), so the card pass reads the run as a whole. For runs of 17 to 19 digits the measurement is the one of card-bare-run-17-to-19-without-card-word; longer runs were not measured.
Shape: a card number with more digits glued before or after it. A run of 17 to 19 digits needs a card word before it and a valid checksum of the whole run, and longer runs are not read.
Hidden instead: the same card alone, and a run of 19 digits with a valid checksum after a card word.
Card: none
Test: KNOWN MISS card-glued-to-more-digits: more digits glued after a card number leave it visible when the longer run fails the checksum

## email-git-local-part

Reason: (c) a deliberate scope decided for TRDD-L1I0FP5T (increment 3): the email pass (core/email.ts) hides what the email rule of an earlier report tool hides, span for span, except the address of a git clone over SSH. That address names a service account (git), not a person, and the ssh command rule of the report tool keeps it visible for the same reason. No false-positive count was measured for it. This is the default (rule G): a caller can turn it off with the cloneAddresses option set to hidden, which then hides a clone address like any other address; the report tool does, because its email rule hides a clone address and a report must hide nothing less than before.
Shape: a local part equal to git in any letter case, at a host, when the character right after the matched domain is a colon followed by a letter, a digit, a slash, a tilde, an underscore or a hyphen (the scp-like clone form: git, at sign, host, colon, owner, slash, repository), or when the local part comes directly after ssh:// or git+ssh:// (the URL form; the scheme in any letter case).
Hidden instead: a git local part anywhere else (alone, before a comma or a dot, before a colon followed by a space, a dot or nothing), a local part that only contains git (a letter before it, or git then a dot and more characters), and any other local part after ssh://.
Card: none
Test: KNOWN MISS email-git-local-part: a git clone address, in the scp-like form or after ssh://, is not hidden, a git address anywhere else is

## email-non-ascii

Reason: (c) a deliberate scope: the email pass reads the same ASCII character classes as the email rule of an earlier report tool, so that the two rules give the same spans. No false-positive count was measured for a wider class.
Shape: an address with a non-ASCII letter in the character right before the at sign (the local part is then empty), or inside the domain (the labels stop there). A non-ASCII letter earlier in the local part leaves the letter visible and hides only the ASCII characters after it.
Hidden instead: the same address written with ASCII letters only.
Card: none
Test: KNOWN MISS email-non-ascii: an address with a non-ASCII letter right before the at sign or inside the domain is not hidden, an ASCII one is

## email-quoted-local-part

Reason: (c) a deliberate scope: the local-part class has no quote, as in the email rule of an earlier report tool, so a quoted local part (allowed by the mail standard, rare in practice) is not read. No false-positive count was measured for a rule that reads quotes.
Shape: a local part in double quotes, with or without spaces inside, followed by the at sign and a domain: the quote right before the at sign ends the local part before it starts.
Hidden instead: the same words without the quotes (with spaces inside, the part after the last space is hidden).
Card: none
Test: KNOWN MISS email-quoted-local-part: an address whose local part is in double quotes is not hidden, the same words unquoted are

## email-ip-literal-domain

Reason: (c) a deliberate scope: a domain must end in a label that starts with two letters, as in the email rule of an earlier report tool, so a domain that is an IP address is not read, in brackets or not. No false-positive count was measured for a rule that reads them.
Shape: a local part, the at sign, then an IPv4 address with or without square brackets around it.
Hidden instead: the same local part with a host name that has a label of two or more letters at the end.
Card: none
Test: KNOWN MISS email-ip-literal-domain: an address whose domain is an IP address, in brackets or not, is not hidden, a host name is

## email-single-label-domain

Reason: (c) a deliberate scope: the domain needs at least two labels, as in the email rule of an earlier report tool (a single label such as a machine name is not a public address). No false-positive count was measured for a rule that reads them.
Shape: a local part, the at sign, then one label with no dot, for example the name of a local machine.
Hidden instead: the same local part with a domain of two or more labels.
Card: none
Test: KNOWN MISS email-single-label-domain: an address whose domain has one label is not hidden, with two labels it is

## email-tld-without-two-leading-letters

Reason: (c) a deliberate scope: the address ends after the leading letters of the last label that starts with two or more ASCII letters, as in the email rule of an earlier report tool. A domain whose labels after the first all start with a digit or with a single letter has no such label. No false-positive count was measured for a wider rule.
Shape: a local part, the at sign, a host, then a last label that starts with a digit (all digits, or digits then letters) or with one letter followed by a digit or a hyphen, or is one letter.
Hidden instead: the same domain with a last label that starts with two or more letters.
Card: none
Test: KNOWN MISS email-tld-without-two-leading-letters: an address whose last label starts with a digit or with a single letter is not hidden, with two letters first it is

## email-domain-tail-after-letter-run

Reason: (c) a deliberate scope: the address ends after the leading letters of its last label, as in the email rule of an earlier report tool, so what follows those letters inside the label stays visible. No false-positive count was measured for a rule that reads the whole label.
Shape: an address whose last label is two or more letters followed by a digit or a hyphen (letters then digits, or an internationalized domain in its xn-- form): the letters are hidden, the rest of the label stays visible.
Hidden instead: the same address with a last label of letters only (hidden whole).
Card: none
Test: KNOWN MISS email-domain-tail-after-letter-run: the digits, or the hyphen and digits, after the leading letters of the last label stay visible, a last label of letters is hidden whole

## inline-value-cut-at-terminator

Reason: (c) a bound kept on purpose: the unquoted value class of the mid-line pass (core/patterns.ts:653, INLINE_NAME_VALUE, and :655 for flags) stops at whitespace, a quote, a backslash and ; & | < > ( ) { } [ ] , #, because those characters end a value in shell, YAML flow and JSON text, and a longer class would swallow the next word, the closing bracket or the next pair of the line. TRDD-0UVFDPQP (INLINE-1 spec B1).
Shape: an unquoted mid-line value that holds one of those characters, for example cd app; DB_PASSWORD=<part>;<rest> npm start.
Hidden instead: the part before the terminator when it looks like a secret (at least 6 characters with a digit, or at least 16); the whole value when it is quoted.
Card: TRDD-0UVFDPQP
Test: KNOWN MISS inline-value-cut-at-terminator: an unquoted mid-line value ends at its first whitespace, quote, backslash or one of ; & | < > ( ) { } [ ] , # so a value holding one is hidden only up to it, or not at all when that prefix is not secret-shaped

## inline-identifier-without-digit

Reason: (c) a false-positive trade-off cited at core/patterns.ts:686 (gate 4 of inlineHides): an unquoted mid-line value that is an identifier (letters and underscores) with no digit is read as a variable name, because f(password=some_long_identifier) and password=getPassword are code far more often than secrets. No false-match count was measured for the opposite choice. TRDD-0UVFDPQP (INLINE-1 spec B, gate 4).
Shape: an unquoted mid-line value of 16 or more letters and underscores with no digit, for example echo API_KEY=<letters only>.
Hidden instead: the same shape with a digit in it (hidden, and not copied to other places: an identifier-shaped value is never propagated), and the same value as a whole line (the line pass of redactAssignments reads it).
Card: TRDD-0UVFDPQP
Test: KNOWN MISS inline-identifier-without-digit: an unquoted mid-line value of letters and underscores with no digit is read as a variable name and not hidden, the same value with a digit is

## inline-spaced-equals

Reason: (c) a deliberate scope: the separator of the mid-line pass is = with no whitespace on either side, or a colon (core/patterns.ts:653), because a mid-line name = value with spaces is almost always code (a comparison, a default argument, an assignment in a source file) and was not measured for false matches. TRDD-0UVFDPQP (INLINE-1 spec B1).
Shape: a mid-line secret-name pair with spaces around the equals sign, for example if ok: x.password = <value>.
Hidden instead: the same pair with no spaces, and the spaced pair as a whole line (the line pass reads it).
Card: TRDD-0UVFDPQP
Test: KNOWN MISS inline-spaced-equals: a mid-line name = value with spaces around the equals sign is code, not read, so it is not hidden; the same pair with no spaces is

## url-user-token-not-key-shaped

Reason: (a) a user part with no password is taken as a token only at 32 or more characters of letters, digits, underscore and hyphen with a digit that propagates() accepts. A rule for a shorter or word-like user part would hide user names, which are the ordinary content of that position; no false-positive count was measured, the floor is a choice (secrets-shield-core#8).
Shape: a token with no known prefix in the user part of a URL, with no password: 31 characters or fewer, or only letters, or a lowercase word with hyphens (a word-like fake such as three words joined by hyphens).
Hidden instead: the same URL with a 32-or-more-character key-shaped user part (a 40-character hex token, for example), and any token with a known prefix (ghp_ and the other rules).
Card: none
Test: KNOWN MISS url-user-token-not-key-shaped: a short or word-like token in the user part of a URL is not hidden, a 40-character one is

## session-name-with-ordinary-value

Reason: (a) `session`, `sessionid` and `sessid` name many things that are not secrets (a mode, a number, a window name), so outside a cookie context the value is hidden only when it is key-shaped: 40 or more base64 characters with an upper-case letter, a lower-case letter and a digit (secrets-shield-core#7).
Shape: a bare session name with a shorter value, or one without upper case, such as a 32-character lowercase hex session id, outside a Cookie or Set-Cookie header, a curl -b or --cookie argument and a "Cookie" key.
Hidden instead: the same name with a 40-character key-shaped value, the same pair in a cookie context, and any value under a name with `session_key` in it.
Card: none
Test: KNOWN MISS session-name-with-ordinary-value: a bare session name with a lowercase hex value is not hidden, with a long key-shaped value or in a cookie context it is

## cookie-name-outside-the-list

Reason: (c) a deliberate scope of the cookie passes (core/patterns.ts cookiePairs): a cookie value is hidden when isSecretName accepts its name, or the name is session, sessionid, sessid, phpsessid or jsessionid. Other names of session cookies are not guessed.
Shape: a session cookie under another name, such as connect.sid, __Host-session, _app_session or session_id, in a cookie context.
Hidden instead: the same value under session or PHPSESSID.
Card: none
Test: KNOWN MISS cookie-name-outside-the-list: a session cookie value under another name is not hidden, under a listed name it is

## cookie-pair-after-a-comma

Reason: (c) a deliberate scope of the cookie passes (core/patterns.ts cookiePairs): pairs are separated by a semicolon only. Reading a comma as a separator would read the arguments of code such as a signature `(cookie: str, password=default)`.
Shape: several Set-Cookie headers folded into one line with commas, the secret pair after a comma.
Hidden instead: the same pair after a semicolon or after its own Set-Cookie header.
Card: none
Test: KNOWN MISS cookie-pair-after-a-comma: a secret pair after a comma in a folded Set-Cookie is not hidden, after a semicolon it is

## cookie-value-partly-a-marker

Reason: (c) a deliberate scope, as for connection strings: a value that holds a marker was hidden by an earlier rule, which already counted it; hiding it again would count it twice and change its kind.
Shape: a cookie value made of a token with a known prefix and more text glued to it. Also a plain cookie value with a mark of an earlier redaction glued to it. v0.4.0 shows that too; with a terminal code before the name of the header and another one before the mark it hid it by chance through redact and redactText, in a document inside a string, or in a line of JSON when the codes are written as text.
Hidden instead: the token itself, under its own kind.
Card: none
Test: KNOWN MISS cookie-value-partly-a-marker: the text glued to a token in a cookie value stays, the token is hidden

## curl-after-an-open-quote

Reason: (c) a bound of the curl walk (core/patterns.ts QUOTE_READINGS): each of its three readings goes over the text once; reading again from every curl word inside a quote would not be linear.
Shape: a curl command left with an open quote, then on a later line a second curl command that does not start its line, with a quoted argument over several lines before its cookie argument.
Hidden instead: the same second command at the start of its line, or after a shell prompt, and one whose cookie argument is on the line of the command.
Card: none
Test: KNOWN MISS curl-after-an-open-quote: a curl command in the middle of a line, after a quote that an earlier curl left open, is not read past a quoted argument over several lines, at the start of its line it is

## curl-line-in-data-after-an-open-quote

Reason: (c) a bound of the curl walk (core/patterns.ts QUOTE_READINGS): each of its three readings takes one view of where quotes end; no reading both leaves out the unmatched quote and keeps the later argument whole.
Shape: a quote left open by an earlier curl line, then a curl command whose quoted argument over several lines has a line that starts with curl, then its cookie argument.
Hidden instead: the same command without the earlier open quote.
Card: none
Test: KNOWN MISS curl-line-in-data-after-an-open-quote: after a quote that an earlier curl left open, a cookie argument behind quoted data with a line that starts with curl is not hidden, without the open quote it is

## cookie-set-by-code

Reason: (c) a deliberate scope of the cookie passes: the contexts are a Cookie or Set-Cookie name followed by a colon, a curl -b or --cookie argument and a "Cookie" object key. Assignments and call arguments in source code are not read.
Shape: a cookie string assigned to a header by code, or passed to a call next to the header name, such as headers["Cookie"] = "..." or set("Cookie", "...").
Hidden instead: the same pairs after the name and a colon.
Card: none
Test: KNOWN MISS cookie-set-by-code: a cookie string assigned to a header by code or passed to a call is not hidden, after the header name and a colon it is

## ansi-hidden-payload

Reason: (c) a deliberate scope of redactAnsi (core/ansi.ts): its output is printed again, and the owner requires every escape sequence, embedded links included, to come back unchanged.
Shape: a secret inside an escape sequence: a link address, a window title, a clipboard write.
Hidden instead: the same secret as visible text, also as the text of a link.
Card: none
Test: KNOWN MISS ansi-hidden-payload: a secret inside a link address or a window title stays in the output

## ansi-drawn-in-pieces

Reason: (c) a bound of redactAnsi (core/ansi.ts): it reads text in the order it is written, with a break at each cursor move, and does not emulate a screen.
Shape: one secret written in two pieces with a cursor move between them, also when the pieces end up side by side on screen.
Hidden instead: the same secret written in one piece, also when colour codes cut it.
Card: none
Test: KNOWN MISS ansi-drawn-in-pieces: a token drawn in two pieces by a cursor move is not found, the same token in one piece is

## ansi-few-symbols

Reason: (c) a bound of redactAnsi (core/ansi.ts): after a secret label, a finished drawing of at most three different symbols is read as a drawn line and left as it is.
Shape: a value written in the line-drawing set that uses at most three different letters, such as `kqkqkqkqkq`. The screen shows it as line symbols.
Hidden instead: the same value in plain text, and a drawn value of four or more different letters.
Card: none
Test: KNOWN MISS ansi-few-symbols: a value of at most three different drawing letters inside a finished drawing is not found, four are


## inline-code-shape

Reason: (a) without these exceptions the mid-line pass hides ordinary code and prose: of 41 lines it changed on 6267 real files, 14 were a test label, a fetch option, a type name, a file name, a version or a template (secrets-shield-core#7).
Shape: in the middle of a line, a value after the label PASS with a colon; include, omit or same-origin under credentials; an unquoted word of letters that starts with a capital and ends in a question mark; a backticked file name, dotted version number or text holding a ${ placeholder.
Hidden instead: PASS with an equals sign, any other value in those places, and the same pair as a whole line when the line pass accepts it.
Card: none
Test: KNOWN MISS inline-code-shape: a mid-line secret shaped like a label, an optional type or a dotted version is not hidden

## glued-key

Reason: (c) a bound kept for a reason named in the entry: hiding it needs one more hiding rule, and on 2026-12-23 the owner chose none beyond the one for keys glued together; this form was not named in that question (TRDD-TAZDN7T1).
Shape: An sk- key and an hf_ key written directly after x_, as in see x_<key> here. More generally a provider key glued to a letter, digit or underscore, except a run of 3 or more x or X. Also a Bearer value or an ssh public key that follows a run of stars, dots or bullets with nothing between them (reported by a consumer on 0.5.0-rc3, not pinned).
Hidden instead: The same key standing alone, as in see <key> here, hidden by redact, redactJsonLine, redactAll and redactAnsi; and, from v0.5.0, a provider key that touches a run of 3 or more x or X on either side (core/tests/glued-keys.test.ts).
Card: TRDD-TAZDN7T1
Test: KNOWN DEFECT TRDD-TAZDN7T1 glued-key: an sk- key and an hf_ key glued after x_ stay visible through redact, redactJsonLine, redactAll and redactAnsi, the same key standing alone is hidden by each of them

## digit-free-bearer

Reason: (c) a bound kept for a reason named in the entry: hiding it needs one more hiding rule, and on 2026-12-23 the owner chose none beyond the one for keys glued together; this form was not named in that question (TRDD-TAZDN7T1).
Shape: A Bearer value of letters only, with no digit, in an Authorization pair nested inside a JSON string of a JSON line. redact, redactAll and redactAnsi leave it visible, and redactJsonLine leaves it visible when a line-number prefix such as 12: comes first.
Hidden instead: The bare JSON line, which redactJsonLine hides.
Card: TRDD-TAZDN7T1
Test: KNOWN DEFECT TRDD-TAZDN7T1 digit-free-bearer: a Bearer value of letters only, nested in a JSON string, stays visible through redact, redactAll, redactAnsi and redactJsonLine after a line-number prefix, and redactJsonLine hides it on the bare line

## invisible-character-splits-token

Reason: (c) a bound kept for a reason named in the entry: hiding it needs one more hiding rule, and on 2026-12-23 the owner chose none beyond the one for keys glued together; this form was not named in that question (TRDD-264LU2EZ).
Shape: An sk- key with a zero-width space (U+200B) inside it after its first six characters. The part after the space stays visible through redact and redactAnsi.
Hidden instead: The same key with no zero-width space, hidden whole by redact and redactAnsi.
Card: TRDD-264LU2EZ
Test: KNOWN DEFECT TRDD-264LU2EZ invisible-character-splits-token: a zero-width space inside a key hides it from redact and redactAnsi, without it both hide the key

## ansi-escape-eats-first-letter

Reason: (c) a bound kept for a reason named in the entry: behind a code that was cut off, the first letter of the text ends the code for a terminal too. redactAnsi reads it back into the text, but not for m, K, H and J, which end the colour, erase and cursor codes of all ordinary output, and it takes either the codes without parameters, or all of them, or all but the cursor moves for cut ones, never one here and another of the same kind not there (TRDD-EIQVEAD9, TRDD-4W9L14BF).
Shape: A name whose first letter is m, K, H or J right after ESC [ or the 8-bit CSI, with or without parameters (tested with m): the value stays visible. Also a key behind a cut code with parameters (ESC [ 1;2) that a second, whole code of another kind than colour, erase or cursor move cuts in two, such as a scroll region (ESC [ 1;24r).
Hidden instead: A key, an assignment, an option and a private key behind a lone ESC, behind ESC [ or behind the 8-bit CSI; from v0.6.0 also with parameters or a blank behind those two. The same assignment with no escape.
Card: TRDD-EIQVEAD9
Test: KNOWN DEFECT TRDD-EIQVEAD9 ansi-escape-eats-first-letter: redactAnsi misses a name whose first letter m, K, H or J ends a cut code, and a key that a second code cuts; it hides a key behind a cut code

## other-written-escapes

Reason: (c) a bound kept for a reason named in the entry: applyAfterEscapes in core/patterns.ts reads the escapes of C, JSON and URLs and terminal codes, and takes no rarer encoding, because each more is a guess about what ordinary letters mean.
Shape: A provider token with no character between it and a quoted-printable =3D, a doubly encoded %2522, a backslash with one or two octal digits (other than backslash-0), a two-byte terminal code written as text (\u001b7), or a terminal code that has no end or holds a % (ESC % G). It stays visible through redact. A letter, digit or underscore right before a token has the same effect.
Hidden instead: A token right after a written \n, \r, \t, \a, \b, \e, \f, \v, \0, \012, \x22, \u0022, \U0001f511 or %22, and right after a terminal code: colours, erase, cursor moves and modes (ESC [ or the one-byte CSI to its last letter), character sets and two-byte codes with a real escape byte, and colours, cursor moves, modes and character sets with the escape byte written as \u001b, \x1b, \033, \e or ^[.
Card: TRDD-Z5T7IXAW
Test: KNOWN MISS other-written-escapes: a token right after a quoted-printable =3D, a doubly encoded %2522 or a written two-byte code stays visible, after the other written escapes it is hidden

## known-object-key

Reason: (c) a bound kept for a reason named in the entry: redactKnownDeep promises that the value keeps its shape, and a changed key would break the caller that reads the result by its keys; docs/API.md says so (TRDD-LYDQNS0T).
Shape: An object key equal to a known secret value, in an object that also has the same value as the string value of another key. redactKnownDeep leaves the key as it is.
Hidden instead: The same value as a string value, which redactKnownDeep masks.
Card: TRDD-LYDQNS0T
Test: KNOWN DEFECT TRDD-LYDQNS0T known-object-key: redactKnownDeep leaves an object key equal to a known value and masks the same text as a value

## json-string-not-decoded

Reason: (c) a bound kept for a reason named in the entry: the owner was offered a rule for it on 2026-12-23 and did not choose it (TRDD-OCJGTOZM). v0.4.0 has it too, in every function named here.
Shape: A secret assignment inside a JSON string, in two forms: right after a line end or a tab, which JSON writes as backslash-n and backslash-t (password=<v>, token: <v>), and with its value in double quotes, which JSON writes with a backslash (export TOKEN=\"<v>\", --password \"<v>\"), whatever stands before the name. redactText and redactDeep decode only the strings of a line that is one whole JSON object or array. So both forms stay visible when text stands before or after the JSON on its line (a grep prefix, a numbered line, [INFO]), when two documents share a line, and in a pretty-printed document. redactJsonLine leaves them visible in the same places except a pretty-printed document given alone, and when it is given several lines at once. redact, redactAll and redactAnsi read the text as given and leave both forms visible in any JSON. So does scan/scan.ts in every file that is not .jsonl or .ndjson, a .json file and JSON lines in a .log file included, with and without --redact, and it then exits 0: it uses the plain passes there (pinned in scan/tests/json-in-plain-files.test.ts).
Hidden instead: Both forms through redactText, redactDeep and redactJsonLine when the line is one whole object or array, except what the same text shows outside JSON (a mid-line name = value with blanks around the sign, inline-spaced-equals). In all these places too: the assignment without double quotes at the start of the string or after a blank, a member of the JSON itself ("password": "<v>"), a Bearer value with a digit, a tool password, a URL password and a provider key.
Card: TRDD-OCJGTOZM
Test: KNOWN DEFECT TRDD-OCJGTOZM json-string-not-decoded: in JSON that is not one whole line an assignment behind a written line end or with its value in escaped double quotes stays visible through redactText and redactDeep, in a JSON line it is hidden

## tool-argument-list

Reason: (c) a bound of the tool-context pass (core/tool-contexts.ts): it reads a command written as text, not a command split into a list of strings.
Shape: A password given to a tool in an argument list whose items are separate strings, for example a JSON array holding sshpass, -p and the password. It stays visible through redact and redactDeep. By the same bound a password that starts or ends with a blank, that starts with $, {, % or <, stays visible in every tool context, because references are written that way (toolContextHides in core/patterns.ts); this holds in single quotes too, where a shell reads no variable (a rule for it was offered to the owner on 2026-12-23 and not chosen; behind mysql --password= in single quotes only the form with $ is visible), and with the sign escaped (\$ummer24), which 0.5.0-rc1 and rc2 hid and v0.4.0 did not (postponed with it by the agent, TRDD-55E8VW0C). So does one that is a sentence word, unquoted, after docker login -p or --password (with, the, argument and the like; the list is in toolContextHides). More bounds: a password piped into --password-stdin (echo <v> | docker login --password-stdin) is not read; a netrc, config set or URL query value whose quote closes on another line is not read; a glued mysql password made only of digits, dots and colons that ends in a colon and digits is read as a port mapping (docker run -p8080:80), and one of up to 5 digits after ssh or a tool like it as a port (ssh mysql ssh -p2222 host); a glued mysql password that spells an option of find (rint, rint0, rintf, erm, ath, rune, id) or starts like a long mysql option (ort, rotocol, rompt, ager, ipe, lugin) is read as that option; a password written like a plain long option (two hyphens, then lower-case letters and hyphens only) after an option that takes the next word is read as an option; a password after a parenthesised group of more than 512 characters that holds a spaced separator is not reached; inside a string, a backslash and an n after a plain word read as a line end and end the command, so a password after a Windows folder such as out\new, or C:\Program Files\new without quotes, is not reached (both pinned as visible). A plain word holds only letters, digits, a blank in quotes and the signs ! " ' ( ) , - . : ; ? _ and the backtick, and is no drive, dot folder or !NAME! variable; written colour codes and \u escapes do not count, nor do a written \r or \t right before the line end, so a folder named exactly r or t before the folder that starts with n is a miss too (not pinned). A URL, 2>&1, /dev/null and a quoted argument with a colon and a blank or a JSON key end the command too, because no folder can follow them; a quoted value with a blank after config set, or after a quote in a URL query, is left as in an assignment; and an unquoted password with a backslash before n, r, t or u is hidden only up to that backslash, which reads as an escape of serialized text (read from the code, not pinned). Most other shapes are pinned in core/tests/tool-contexts.test.ts, and core/tests/tool-contexts-generated.test.ts checks generated commands, alone and inside a string of another command, of source code or of JSON, with the password plain, quoted, escaped or in pieces.
Hidden instead: The same command as one string. The pass prefers a false hit to a leak: when mysql stands anywhere earlier in a command, also as a user, a host or a service name (docker exec mysql, systemctl status mysql), a later glued -p value is hidden, so ssh mysql other -p2222 host loses its number (pinned in the same file); the word after sshpass -p is hidden in prose too; a variable of cmd.exe written !NAME! is hidden, because !Summer24! is an ordinary password; in a string with quotes of several levels the hidden stretch can run past the end of the string; and inside a string a written line end does not end the command after a word, quoted or not, that holds any other sign than the plain ones above, for example a path, NAME=value, "a=1&b=2", user@host, @file, $VAR, {}, a single letter with a colon (-u a:b) or a written \t in its middle, nor before a word with a file extension (run.sh) or one that ends at an escaped quote, nor, through redact, in JSON inside JSON, where the line end has more than one backslash (redactJsonLine reads each level on its own and ends it there), so a -p or -u value on the next line can be hidden too.
Card: TRDD-ZY42VOQ1
Test: KNOWN MISS tool-argument-list: a password in an argument list of separate strings stays visible, the same command as one string is hidden

## unlabeled-long-token

Reason: (c) a bound kept for a reason named in the entry: a long random-looking string with no name and no known prefix cannot be told from a checksum or a content hash, so redact leaves it (secrets-shield-core#7 request 4; owner ruling of 2026-12-22: hide it only when a consumer asks).
Shape: 32 or 64 hex digits, 44 base64 characters or 36 lowercase letters and digits, alone or as the value of a neutral name, through redact, redactAll and the bridge without the option.
Hidden instead: The same strings with the option unlabeled (core/unlabeled.ts), and under a secret name without it.
Card: TRDD-J6ONINF8
Test: KNOWN MISS unlabeled-long-token: a long token with no name stays visible unless the option unlabeled is on, the same token under a secret name is hidden

## over-half-masked-value

Reason: (c) a bound kept for a reason named in the entry: the owner ruling of 2026-12-19 on secrets-shield-core#17 (version A1, alreadyMasked in core/patterns.ts): an assignment-like value whose mask runs are more than half of its length counts as already redacted.
Shape: The value of a secret-named assignment (a line, a JSON or escaped-JSON pair, a mid-line assignment) or of a tool argument whose mask runs are more than half of it, when no visible piece between the runs could be a whole secret. A mask run is one or more ellipsis characters, 3 or more dots, stars or bullets, 4 or more x or X with no letter or digit beside them, or 8 or more x or X. A piece could be a whole secret from 6 characters on, or when it is a provider token. Three kinds of piece are not: a fixed placeholder word (PLACEHOLDER_WORD in core/patterns.ts, for example password or changeme; a form that takes any content, such as <...> or $(...), is judged like any other piece); a piece of 6 to 15 characters without a digit that ends in - or _ (a prefix such as sk-proj-); and a piece of 6 to 15 characters without a digit that holds test, fake, example, dummy, sample, redacted, placeholder, mask or hidden in any case. So a secret of 5 characters or fewer beside a longer run stays visible, and so does a password without a digit, signs included, that has one of these forms. A value that starts with os.environ is read as a reference to its end, mask included, so it stays visible too, as in v0.4.0.
Hidden instead: The same secret alone; a longer secret beside a run of any length; a value made mostly of x whose runs are shorter than 8; the secret cut with an ellipsis or three dots after a visible prefix (one or three characters are never more than half, and the text does not say how long the whole value was; owner ruling of 2026-12-22: keep hiding it, no table of provider lengths); the secret padded with other mask characters (U+25CF, U+00B7, #); and a provider token whose body is x or X runs, hidden by the owner decisions of 2026-11-05 because the rule is not applied to provider rules.
Card: TRDD-L3MWJYOE
Test: KNOWN MISS over-half-masked-value: a secret of 5 characters or fewer padded with a longer mask run is left visible, a longer one, one cut with an ellipsis or three dots, or one padded with other mask characters is hidden

## terminal-code-gaps

Reason: (c) a bound kept for a reason named in the entry: the owner was offered a rule for it on 2026-12-23 and did not choose it (TRDD-PJ5HZQ8W). Cause: readPastCodes in core/patterns.ts reads the text a second time without the codes TERMINAL_CODE in core/escape.ts matches (colour, erase and OSC codes such as links, and the charset switch ESC ( B, real or written as text) and does not emulate a screen. Which codes it reads past was agreed with the consumers for v0.4.0 (TRDD-Z5T7IXAW).
Shape: Through redact, redactText, redactDeep and redactJsonLine: (1) a secret cut in two by a code that TERMINAL_CODE does not match: a cursor move, a clear (ESC [ 2 J), a mode (ESC [ ? 25 h), the one-byte CSI, another character set (ESC ( 0), a two-byte code (ESC 7), or a code written with ^[; (2) an assignment, a password in a URL or a tool password with no character between it and such a code before it, or an assignment with such a code that ends in a letter or digit before its value. Also, through redactText on a line of JSON: a private key whose END line is cut by a colour code is hidden to the end of the text, and an assignment behind an escape earlier on that line can then stay visible, because the line is no longer JSON. (3) The value of a quoted secret name that goes on behind a written code and an escaped quote (`"password":"<v>\\u001b[0m\" done"`): v0.4.0 hid <v>, and took the end of the string with it, so the line was no JSON.
Not covered in either direction: a two-byte code or a link written with ^[ or, for the two-byte code, as text (^[7, ^[]8;;, \u001b7); a token or a value that touches one stays visible.
Hidden instead: A whole provider token or a Bearer value right after any other of these codes; the same secrets with a space or a line end after the code; an assignment whose value stands right before any other of these codes, unless a bracket follows the code (`<v>^[[33m(x)` reads as a call); the same secret cut at any place by, or right after, a colour, erase or link code or the charset switch ESC ( B, also when the code is written as text (\u001b, \U001B, \x1b, \033, \e). In raw terminal output redactAnsi reads past all of these codes that hold a real escape byte, except that it breaks the text at a cursor move.
Card: TRDD-PJ5HZQ8W
Test: KNOWN DEFECT TRDD-PJ5HZQ8W terminal-code-gaps: a cursor move splits a token, and an assignment or a URL right after a cursor or mode code stays visible

## assignment-glued-to-a-token

Reason: (c) a bound kept for a reason named in the entry: a token rule takes every letter behind the token, so the name of an assignment that stands directly behind it goes with it, and no name is left for the value. Text with terminal codes is read as the same text without them.
Shape: password=<v> with nothing between it and a provider token before it, through every entry point. With codes too, wherever they stand inside the token or the value, when none stands between the two. Also the rest of a key behind a code, when a second token stands directly before the key and the rest ends in a dash and the name of a secret before a sign (`<token>ESC(Bsk-ant-<..>ESC[K<25 characters>-seESC[mcret=`): the rest reads as a name. v0.4.0 hid it.
Hidden instead: The same with a space, a line end or a terminal code between the token and the name; most of what v0.4.0 hid, which did not know every code as one (a written ESC ( B, a code with two backslashes or more), because the text is also read without only the codes that v0.4.0 knew; the password of a URL directly behind a token.
Card: TRDD-3NELS1QH
Test: KNOWN MISS assignment-glued-to-a-token: password=<v> directly behind a token stays visible, with no code in the text and with codes inside the token and the value, with a space or a code between them it is hidden

## value-before-a-glued-secret

Reason: (c) a bound kept for a reason named in the entry: the passes for URL passwords and assignments run one after the other, and a value that holds a marker of an earlier pass is not judged again, because a text that was redacted before must come back unchanged.
Shape: password=<v> or --password <v> with a URL password (-https://user:<w>@host) or another assignment (-token=<w>) glued to it: <w> is hidden and <v> stays visible, in v0.4.0 too. In 49 of 32,400 results for lines with two such secrets and codes, v0.4.0 or 0.5.0-rc5 hid the one that shows now, by chance: with ESC ( B in a string of JSON, which they did not read past there.
Hidden instead: Both with a space, a comma or a line end between them; both when the glued part is a URL query with a secret name (?token=<w>).
Card: TRDD-3NELS1QH
Test: KNOWN MISS value-before-a-glued-secret: password=<v> with a URL password or another assignment glued to it leaves <v> visible, with a space between them it is hidden

## name-behind-a-colon

Reason: (c) a bound kept for a reason named in the entry: a secret name is read at the start of the text and behind a blank, a quote or one of ; | ( { [ , but not behind a colon, where most names are parts of a path, a scope or a URL (INLINE_NAME_VALUE in core/patterns.ts).
Shape: <word>:password: <v> or <word>:password: "<v>" in the middle of a line, also behind another secret (machine h login u password <w>:password: <v>): <v> stays visible, in v0.4.0 too. From 0.6.0 <word>:password: "<v>" is hidden when <v> has a digit, and letters of both cases or 16 characters, and no secret is read in front of the name (secrets-shield-core#39).
Hidden instead: The same with a semicolon, a comma or a blank in place of the colon.
Card: TRDD-3NELS1QH
Test: KNOWN MISS name-behind-a-colon: <word>:password: <v> leaves <v> visible, with a semicolon, a comma or a blank before the name it is hidden

## quoted-value-behind-a-glued-name

Reason: (c) a bound kept for a reason named in the entry: a token reads on over a name glued to it, and the rules for Bearer and Basic values, cookies and URL queries do not judge what stands behind that name; the pass for assignments does (token=<w>-token="<v>").
Shape: Bearer <w>-token="<v>", Cookie: session=<w>-token="<v>", Authorization: Basic <w>_authToken="<v>" and ?token=<w>-token="<v>" with nothing but - or _ between: <v> stays visible, in v0.4.0 too. Through redactText on a line of JSON v0.4.0 hid <v> by chance when ESC ( B or ESC [K stands before the name, because it took the bracket of the code for the start of the name.
Hidden instead: The same with a space before the name.
Card: TRDD-3NELS1QH
Test: KNOWN MISS quoted-value-behind-a-glued-name: Bearer <w>-token="<v>" leaves <v> visible, with a space before the name it is hidden

## copies-hunted-with-their-signs

Reason: (c) a bound kept for a reason named in the entry: a copy is hunted for only when the value alone is strong enough (prop-refused-shapes). v0.4.0 sometimes took a sign beside a value for a part of it, which made a weak value strong by chance, and it broke the JSON of the copy.
Shape: Three forms that v0.4.0 did better, and two that it did not. (1) A number of 14 digits or more behind a string that ends in the name of a secret (["password=",<n>,"y"]) is hidden, and a second <n> elsewhere stays visible; v0.4.0 hunted for it with its commas. The same holds for a number behind an unfinished tool password when it also stands behind such a name: in ["curl -u me:",<n>,"token=",<n>,"y"] only the second one is hidden. A number in a tool password behind a name (sshpass -p DB_PASSWORD=) is hidden there and nowhere else in the text, and a number behind the string that ends in that name stays visible, as in v0.5.0-rc8. Numbers under four characters in such a list stay. (2) Not better in v0.4.0, which hid neither place: a number with a point or an exponent as the password of a tool, a netrc entry, a config set or a URL parameter, and a list of numbers in the first two and in a quoted URL parameter, is hidden there, and its copy stays visible (sshpass -p <n>, then <n>): hunted for, a copy that is a number of a JSON document broke its line. With a name in front (sshpass -p DB_PASSWORD=<n>) v0.4.0 hid the copy of a single number in most cases. (3) Through redactText on a line of JSON, a password in an option inside an option whose quotes do not match (--password=\"--password="<v>) is hidden there, and its copy elsewhere stays visible. (4) Better in v0.4.0: two known secrets that overlap in one place (docker login -pDB_PASSWORD=<x>\n<z>://u:<end of x>\n<z>@h, with \n as two characters): the longer one is hidden, and <z>, the rest of the other one, stays visible there. (5) Better in v0.4.0, by chance: a value of fewer than ten characters at the end of a string of a JSON line (["<w>","pass:\"<w>"]) is hidden there, and a copy that ends another string stays visible. v0.4.0 hunted for the value with the closing quote, hid the copy and broke the line.
Hidden instead: The first one in all forms, and the copies of a value with a letter and a digit and 10 characters or more.
Card: TRDD-4W9L14BF
Test: KNOWN MISS copies-hunted-with-their-signs: the copy of a long number stays visible, the first one is hidden

## value-in-front-of-an-escaped-quote

Reason: (c) a bound kept for a reason named in the entry: a JSON pair is read up to the quote that closes its string, and a value with text behind an escaped quote is not judged as one password, because such a string is mostly a sentence or a cut document.
Shape: "token":"<v>\" more text" on a line of JSON, and the cut form "token":"<v>\"} whose string never closes: <v> stays visible, in v0.4.0 too. With a written terminal code between <v> and the escaped quote ("token":"<v>\\e[m\" more text") v0.4.0 hid <v> through redact and redactText, because it did not know the code and took its first letter for the end of the value.
Hidden instead: The same with both quotes escaped (\"token\":\"<v>\\e[m\"), and with a second escaped quote and nothing behind it.
Card: TRDD-4W9L14BF
Test: KNOWN MISS value-in-front-of-an-escaped-quote: a value with text behind an escaped quote stays visible with and without a written code, with both quotes escaped it is hidden

## password-behind-a-broken-off-link

Reason: (c) a bound kept for a reason named in the entry: a written link ends at ESC and a backslash, and in a line of JSON the backslash of the next escape is taken for that end when a terminal code breaks the link off. The line is then no JSON, so redactText does not read its decoded strings. Three other forms of the pattern were tried for 0.5.0, and each showed a secret that this one hides.
Shape: Through redactText on a line of JSON: the password of a URL, or a token, that a link code cuts which another terminal code breaks off itself (https://u:<part>, ESC ] 8, a colour code, ;;http://h ESC and a backslash, <rest>@h). Both parts stay visible in every version, also through redactJsonLine. With two secrets cut by such codes the line can come back broken. In 0.5.0 it also comes back broken when the link is whole but its end is a lone ESC in front of another escape: the password is hidden there, and v0.4.0 shows it. v0.4.0 did better in one of 20,000 random texts of two secrets cut by such codes.
Hidden instead: The same with a whole link in a URL whose scheme starts a word (https://).
Card: TRDD-4W9L14BF
Test: KNOWN MISS password-behind-a-broken-off-link: a password that a link code cuts stays visible in a line of JSON when another code breaks the link off, with a whole link it is hidden

## short-unquoted-braille

Reason: (c) a bound kept for a reason named in the entry: the last rule of looksSecret in core/patterns.ts hides an unquoted value with no digit only from 16 characters, and braille holds no digit; the owner decided on 2026-12-23 that it stays visible.
Shape: An unquoted value of 1 to 15 braille glyphs (U+2800 to U+28FF, one glyph per byte, so up to 15 encoded bytes) under a secret name.
Hidden instead: The same braille of 16 glyphs (64 and 256 are asserted in core/tests/numeric-glyph-exemption.test.ts), and quoted braille of 3 glyphs or more. Braille is never exempt under the numeric and glyph-bar rule of secrets-shield-core#16.
Card: TRDD-AJ8UASKL
Test: KNOWN MISS short-unquoted-braille: unquoted braille of 1 to 15 glyphs under a secret name is left visible, braille of 16 glyphs and quoted braille of 4 are hidden

## bare-digits-under-secret-name

Reason: (c) a bound kept for a reason named in the entry: the 1-to-7-digit rule of looksSecret in core/patterns.ts leaves such a value before its quoted branch, documented in docs/API.md as numbers of up to 7 digits being left, so a 4 to 7 digit PIN is left with them; the owner decided on 2026-12-23 that it stays visible.
Shape: A bare value of 1 to 7 digits under a secret name, unquoted, quoted or as a JSON pair.
Hidden instead: A bare value of 8 digits or more.
Card: TRDD-RNC29VI2
Test: KNOWN MISS bare-digits-under-secret-name: a bare value of 1 to 7 digits under a secret name is left in every form, quoted and JSON included, 8 digits are hidden

## unquoted-value-under-6-characters

Reason: (c) a bound kept for a reason named in the entry: the last rule of looksSecret in core/patterns.ts hides an unquoted value only from 6 characters with a digit, or from 16 characters, documented in docs/API.md; the owner decided on 2026-12-23 that it stays visible.
Shape: An unquoted value of 5 characters or fewer under a secret name, such as a 4-digit PIN with one separator or a 5-character password.
Hidden instead: The same value quoted, when it has 3 characters or more.
Card: TRDD-26TXTWB0
Test: KNOWN MISS unquoted-value-under-6-characters: an unquoted value under 6 characters under a secret name is left, the same value quoted is hidden

## rest-of-an-unquoted-value-behind-a-sign

Reason: (c) a bound kept for a reason named in the entry: nothing tells the rest of a password from the text that follows it (the next parameter of a URL, a comment, a closing bracket, the next command), so an unquoted value ends at such a sign. Reading on is a new hiding rule, and its false hits are not measured (Emasoft/secrets-shield-core#38).
Shape: An unquoted value under a secret name in the middle of a line, with one of & | < > # ; , a bracket, a backtick or a backslash in it (use password=<a>&<b>): <a> is hidden and <b> stays visible right behind the marker. At the start of a line, with nothing behind the value, only a bracket, a semicolon and a comma end it. An opening parenthesis or square bracket reads as a call or an index, and the whole value stays visible (password=<a>(<b>). v0.4.0 did the same, but for a parameter of a URL, which it did not hide at all.
Hidden instead: The same value in quotes. In quotes a backslash in it leaves the value visible (password="<a>\<b>") in the middle of a line.
Card: TRDD-4W9L14BF
Test: KNOWN MISS rest-of-an-unquoted-value-behind-a-sign: an unquoted value is hidden up to a sign and the rest stays visible, in quotes it is hidden whole

## result-word-under-a-secret-name

Reason: (c) a bound kept for a reason named in the entry: the report of secrets-shield-core#25; test scripts and schemas write such a word behind the name of a secret (the two results of a condition, the type of a member), and a closed list of them (PLAIN_WORD in core/patterns.ts) is no secret.
Shape: Through every entry point: a value that is, whole and in one case, one of the words of PLAIN_WORD (fail, failed, pass, passed, skip, skipped, ok, error in lower or upper case; string, number, boolean, integer, object, array in lower case) under the name of a secret, quoted or not. v0.4.0 hid the quoted ones of three letters or more.
Hidden instead: Any other quoted word there, also behind a question mark; one of the words of three letters or more as a tool password (`sshpass -p`) or a cookie value, in a connection string and between XML tags.
Card: TRDD-ZY42VOQ1
Test: KNOWN MISS result-word-under-a-secret-name: a result or type word under a secret name is left, any other word there and the same word as a tool password are hidden

## readable-paging-value

Reason: (c) a bound kept for a reason named in the entry: the report of secrets-shield-core#24; a page position is often base64 of a small JSON object (isPagePosition in core/patterns.ts).
Shape: Through every entry point: a value of 16 characters or more that is base64 or base64url of a JSON object in printable ASCII, in which the rules of this library find nothing and no string has a colon in it, under the name of a page token (NEXT_TOKEN, PAGE_TOKEN, nextPageToken, prev_token, continuation_token, with any prefix). A secret in that object under a name that is not known as one stays visible with it. v0.4.0 hid the value.
Hidden instead: The same value under any other secret name; any other value under such a name in an assignment, a JSON pair or a call (in the query of a URL a page token is left whatever its value, as in v0.4.0), base64 of `<user>:<password>` or of an object with a password included.
Card: TRDD-ZY42VOQ1
Test: KNOWN MISS readable-paging-value: base64 of plain text under a paging name is left, random base64 there and the same value under another name are hidden

## word-behind-an-expression

Reason: (c) a bound kept for a reason named in the entry: the report of secrets-shield-core#26; of 160 strings right behind an operator in a sample of real source trees 3 had a digit, 6 were names of variables, 72 shorter than six letters, 48 placeholders (`|| "change-me"`) or results (`? "present"`), and 31 others, 10 of them under `password` and possibly real, so the rule judges the string by its shape (redactDefaults in core/patterns.ts).
Shape: Through every entry point: a password in quotes behind an operator (`password = env.PW || "<v>"`, `??`, `or`, `else`) or in a condition (`c ? "<a>" : "<b>"`) that has no digit, fewer than 6 characters, fewer than 16 without both a capital and a small letter, a blank in it, or only capitals, digits and underscores; one behind a comma, a semicolon or a brace of the expression, or more than 300 characters behind the name; one behind a line end where the expression does not visibly go on (an empty line, a comment line, a line end right behind `password:`, an operator that this rule does not know). v0.4.0 and v0.5.0 show these strings too, and the ones with a digit that this rule hides. A condition written without blanks behind the sign (`password=c?"<a>":"<b>"`) is hidden whole, in those versions as well.
Hidden instead: The same string with a digit and letters of both cases; the same string right behind the sign; a provider token in any of these places.
Card: TRDD-4W9L14BF
Test: KNOWN MISS word-behind-an-expression: a password without a digit behind an operator or a condition is visible, with a digit it is hidden

## word-not-alone-behind-the-sign

Reason: (c) a bound kept for a reason named in the entry: a string right behind the sign of a secret name with something else around it is judged by its shape (redactDefaults in core/patterns.ts, secrets-shield-core#39). In a sample of 19,074 source files a rule for words too would have hidden about 20 places outside tests, many of them names such as `TokenValue`.
Shape: Through every entry point, with blanks around the sign (in brackets also without, `password=("<v>")`): a quoted password without a digit, or with fewer than 16 characters and letters of one case, in brackets (`password = ("<v>")`), on the next line, or with text behind it (`password = "<v>" + x`). With a digit too: one that starts with one of `+ , ; : . ) ] } & | ?`, one with `://` in it, one behind the end of a longer quoted key (`"x/password.py": "<v>"`), on the line below `password:`, in a call or a list (`str("<v>")`, `["<v>"]`), one with a prefix (`b"<v>" + x`), and the rest of a value beside a token that another rule hid (`password = "<v>[JANITOR-REDACTED:jwt]" ok`; with nothing behind it the whole is hidden). v0.4.0 and 0.5.0 show all of these, and those that the rule hides.
Hidden instead: The same string alone behind the sign, a comma, a semicolon or a comment allowed; `password="<v>" foo` without blanks around the sign; a string with a digit and letters of both cases, or with a digit and 16 characters, in brackets, on the next line or with text behind it.
Card: TRDD-4W9L14BF
Test: KNOWN MISS word-not-alone-behind-the-sign: a password without a digit stays visible in brackets, on the next line or with text behind it, alone behind the sign it is hidden

## quoted-value-with-a-space

Reason: (d) an open gap: looksSecret in core/patterns.ts takes a quoted value that holds any whitespace for prose. For whitespace inside, only one narrow form is hidden (isPassphrase): a sample of 32,531 source files (a run with a time limit) held 237 different texts with a blank inside under a secret name, and judged by their form nearly all were sentences, code, labels, paths and test titles; 4 to 7 can be real passphrases (secrets-shield-core#29). For whitespace at an end only, redactDefaults judges the value between the blanks by its shape when the quote seems to open a string: the key stands in quotes, or an even number of such quotes stands before it on the line. That count is asked because in `"token: " DB_PASSWORD="<v>"` the text between two strings has blanks at its ends too.
Shape: Through every entry point: a passphrase in quotes under a secret name when it has two or three words, more than 120 characters, a capital letter, a sign other than a hyphen, or one of the words that messages and descriptions of passwords use (`the`, `is`, `to`, `in`, `from`, `by`, `new`, `old`, `long`, `your`: MESSAGE_WORDS in core/patterns.ts); when an odd number of the same quotes stands before it on its line, or the line starts more than 2,000 characters before it and the key stands without quotes; when the name does not end in password, passphrase or passwd (`secret`, `token`, `pass`); and any passphrase in an option, a call, behind an operator, or without quotes. A password with a space or a tab at its start or end: in an option, a call and behind an operator; behind sshpass -p and mysql -p only at its start; in an assignment or a JSON pair only when it has no digit, or fewer than 16 characters and letters of one case, when it holds a comma, a dot or a bracket (`password=" app.<v>"`), under a name that takes only long keys (STORAGE_KEY, `session`), or when an odd number of the same quotes stands before it on its line (`it's password=' <v>'`) or the line starts more than 2,000 characters before it. v0.4.0 and 0.5.0 show all of them, also in an assignment and a JSON pair.
Hidden instead: The same value without the whitespace; a value with a space at its end behind sshpass -p or mysql -p, from v0.5.0; a value of letters and digits, with a digit and letters of both cases or with a digit and 16 characters, between blanks in an assignment or a JSON pair; from 0.6.0 four or more words of lower-case letters, digits and hyphens under a name that ends in password, passphrase or passwd, in an assignment or a JSON pair (`password="<w> <w> <w> <w>"`); a passphrase in quotes behind sshpass -p or mysql -p.
Card: TRDD-4W9L14BF
Test: KNOWN DEFECT TRDD-4W9L14BF quoted-value-with-a-space: a quoted value with a space inside stays visible, with one at an end only in an option, a call or a tool password, in an assignment it is hidden

## kubernetes-value-under-a-plain-name

Reason: (c) a bound kept for a reason named in the entry: core/credential-files.ts takes a value by the syntax at the value itself (secrets-shield-core#110). That the document is a `kind: Secret` stands on other lines, and a rule for the value alone would hide every base64 value.
Shape: Through every entry point: base64 of a secret in the `data` of a Kubernetes Secret, as YAML or JSON, under a name that says nothing (`value`, `config`). v0.4.0 and 0.5.0 show it too.
Hidden instead: The same value under a secret name; a private key in base64 under any name, from 0.6.0.
Card: none
Test: KNOWN MISS kubernetes-value-under-a-plain-name: a base64 value under a plain name in the data of a Kubernetes Secret is not hidden, under a secret name it is

## credential-file-forms

Reason: (d) an open gap: core/credential-files.ts reads the usual spelling of each file (secrets-shield-core#110). The forms below are rare, or look like ordinary text.
Shape: Through redact: a .pgpass line with a blank in the password, with a backslash in the name of the user (a Windows domain), with an IPv6 address or the path of a socket as host, or with another port than one of PostgreSQL when the host has no dot or the password is weak; `auth:` with a login in YAML without quotes; a YAML block in a list, with a value that holds a blank or is shorter than 16 characters without a digit, or with a `+` of a diff or a line number before each line; a private key in base64 that is wrapped with a backslash or has a `+` or a line number before each line, or that was encoded with other text in front of its `-----BEGIN` line. v0.4.0 and 0.5.0 show all of them.
Hidden instead: The usual spelling: `host:5432:db:user:<v>`, `"auth": "<login>"`, `password: |` with the value on the next line, and a key on one line or wrapped with line ends only; from 0.6.0.
Card: none
Test: KNOWN MISS credential-file-forms: rare spellings of .pgpass, a Docker login, a YAML block and a wrapped key are not hidden, the usual ones are
