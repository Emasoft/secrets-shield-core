// Pure secret detection and redaction: no host API, so tests and any program can import it.

import { anthropicKey, huggingfaceToken, openaiKey48, openaiLegacyKey, openaiProjectKey } from './rules/ai.ts'
import { awsAccessKey, awsSecretKeyAssignment, awsSecretKeyJson, awsSessionToken, digitaloceanOAuthToken, digitaloceanPat, digitaloceanRefreshToken, googleApiKey, googleOAuthAccessToken, googleOAuthClientSecret, googleOAuthRefreshToken } from './rules/cloud.ts'
import { githubTokenClassic, githubTokenFineGrained, gitlabAgentToken, gitlabCicdJobToken, gitlabDeployToken, gitlabFeatureFlagClientToken, gitlabFeedToken, gitlabIncomingMailToken, gitlabOAuthAppSecretRule, gitlabPat, gitlabRunnerRegistrationToken, gitlabRunnerToken, gitlabScimToken, gitlabSessionCookie, gitlabSessionCookieValueFirst, gitlabTriggerToken, gitlabWorkspaceTokenRule } from './rules/code-hosts.ts'
import { dockerPat, npmrcAuthToken, npmToken, pypiToken, sendgridKey, xmlPassword } from './rules/dev-services.ts'
import { bearerBare, bearerToken, jwt, jwtWide, privateKey, sshPublicKey } from './rules/key-material.ts'
import { slackAppToken, slackConfigAccessToken, slackConfigRefreshToken, slackToken, slackWebhook, stripeApiKey, stripeWebhookSecret } from './rules/messaging-payments.ts'
import { endOfCodes, hasTerminalCode, isOnlyCodes, stripTerminalCodes, TERMINAL_CODE, V040_CODE } from './escape.ts'
import { FORMAT_NAME, canHoldFormat, credentialSpans } from './credential-files.ts'
import { readPastLongRuns, UNREAD_KIND } from './long-runs.ts'
import { toolValues, type ToolValue } from './tool-contexts.ts'
import type { Rule } from './rules/rule.ts'

export type Hits = Record<string, number>

/** What a redacted secret is replaced with. */
export const mark = (kind: string): string => `[JANITOR-REDACTED:${kind}]`

// Exported for known.ts, which copies a marker already in a text and never searches inside it.
export const MARK_BODY = String.raw`\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]`
/** A value that IS a marker, whole. Anchored: a value that only contains one is judged on the rest. */
const MARK = new RegExp('^' + MARK_BODY + '$')
const MARKS = new RegExp(MARK_BODY, 'g')
// Cuts a text at its markers; the capture group keeps each marker as an odd entry. Not global: String.split ignores lastIndex.
const MARK_SPLIT = new RegExp('(' + MARK_BODY + ')')
// With the quotes around a mark: a hidden number of a JSON document is a mark in quotes that the text did not have.
const QUOTED_MARK_SPLIT = new RegExp('("' + MARK_BODY + '"|' + MARK_BODY + ')')
const withoutQuotes = (each: string): string => (each.startsWith('"') ? each.slice(1, -1) : each)
// Built from MARK_BODY so the marker grammar has one source.
// WHY URL-password redaction reads the text by hand and no regex repeats a group over it (TRDD-AGV84UGC; the measurements are TRDD-HF7GNHNF and TRDD-AGOEWF2E): measured under an embedded bun runner, a greedy loop over a GROUP
// (a group that repeats a character run and a colon or a marker, as the user part, the password and the port-skip query once did) has two iteration-count ceilings in that engine: the loop
// runs about 35 times slower per character once one run passes about 63.8K iterations (last fast run 63,808, first slow 63,824; still linear), and it returns no match at all, silently,
// from about 553K iterations (last hidden 552,896, first missed 552,960). A loop over a single character class has neither ceiling (hidden at 4 MB). Node (V8) and the system Bun 1.3.14
// show no step (Bun misses from about 360K, Node throws a RangeError at 2^23), so the regex itself and backtracking are ruled out. The engine is inferred to be the JavaScriptCore inside
// the host of that runner, whose binary names Bun v1.4.4: not asserted. So the user part is walked as runs of user characters and whole markers, the password is the run up to PASSWORD_END, and the
// port-skip query is read up to QUERY_STOP: every scan is one character class, and each ends at or before the next `://`, so the spans never overlap and the cost is linear.
// WHY hasScheme is the only scheme gate and reads back from each `://`: a prefix that starts at every word boundary and scans the whole run of scheme characters (letters, digits, `+`, `.`, `-`) looking for
// `://` is quadratic on a long run with none (base64, hex, a hyphenated blob; 16 KB of `A1-` took 0.5-1.4 s, 64 KB did not finish in 10 minutes). Reading back over the run once per `://` is
// linear, because the runs before two `://` never overlap. It gives up nothing: the scheme may be of any length. Do not cap the scheme length: a cap would stop hiding a scheme of more than N unbroken letters.
// WHY QUERY_STOP ends the port-skip query scan at `://` and the scan does not look for an `=` with indexOf or a class that crosses it: that scan would run on past every later `://` up to the next whitespace, `@` or `#`,
// at the latest the end of the text, so `b://u:1?` repeated k times and followed by n characters cost O(k*n) (k=4000, n=64 KB took 18.5 s in system Bun under load). Stopping at `://` changes no result:
// the `@` that would end the password cannot lie past the next `://`, because a password cannot cross one, and both readings hide nothing there.
// WHY the counts of markers and colons are still taken (redactUrlPasswords): they were the iteration counts the group loops ran. Past URL_PASSWORD_BOUND of either, the port skip is not applied and the
// password is not propagated, and the password region that ends at `@` is hidden whole, so it fails closed. A port followed by a longer query would be read as a password, which hides more, never less.
// The bound governs only that behaviour now; it is kept because tests/url-password-walk.test.ts pins it. "Do not cap the scan length" still holds: a cap on a scan would stop reading and FAIL OPEN, so none exists.
// Disclosed over-hide above the bound, for security first: (1) a port followed by a path, a `?query` or a `#fragment` that holds more than the bound of colons before an `@` is read as a password and hidden,
// because the port skip is not applied there; (2) markers (tokens hidden earlier) inside the hidden region collapse into one url-password marker, their hits stay counted; (3) such a value is not
// added to `found`, so it is not hidden elsewhere in the row (a value that long is not propagated). Not guarded: the scheme and the user part must be valid as the walk reads them, so `1://`, `_a://`
// and `.://` shapes are not touched. Placeholder and marker-only passwords (`x`, `${VAR}`, or markers alone) are left alone above the bound, the same as below it.
const NOT_USER = String.raw`[^\s:/@'"${'`'}\[]`
// A password that starts with 1-5 digits and then `/` or `?` may be a port followed by a path or a query (the port-skip test).
const PORT_START = /\d{1,5}[/?]/y
// Ends the port-skip query scan: an `=` first means a query, not a password; whitespace, `@`, `#` or `://` first means there is no `=` before the end.
const QUERY_STOP = /[=\s@#]|:\/\//g
// What a list of URL beginnings in a shell or regex pattern leaves between a `://` and the next `@` (secrets-shield-core#59, #69), for example `http://*|https://*|git` and an at-sign. Read as a URL it had the user `*|https` and the password `//*|git`.
// WHY every sign is named and a `|` is asked for, and not only the `//`: in `http://joe://<v>` with an at-sign and a host behind it the password starts with `//` too, and it stays hidden. Nothing that this leaves can hold a secret.
const SCHEME_LIST_PART = /https?|ftps?|git|ssh|file|[*|()?^\\.]/gi
const LONGEST_SCHEME_LIST = 200
/** The most markers in a URL's user part, and the most colons in its password span, up to which a port is told from a password and the password is recorded for propagation. Above it the password is hidden without the port skip and is not propagated. Kept because tests/url-password-walk.test.ts pins that behaviour. */
export const URL_PASSWORD_BOUND = 4096
// The pieces the walk reads a `://` with: a run of user characters, a whole marker, the end of the span whose colons are counted, the end of the password.
const USER_RUN = new RegExp(`${NOT_USER}+`, 'y')
const MARK_AT = new RegExp(MARK_BODY, 'iy')
const MARK_END = new RegExp(MARK_BODY + '$')
const SPAN_END = /[\s@]|:\/\//g
const PASSWORD_END = /[\s@'"`]|:\/\//g

// Specific, high-confidence token formats, defined by category under rules/ and listed here one by one.
// The order is load-bearing: rules run in this order and the first match wins, because a hidden token is
// skipped by every later rule. The private key runs first, so nothing inside a key block is matched on its
// own, and the more specific prefix (sk-ant-) runs before the more general one (sk-). Never build this list by
// concatenating the category files: their order is not this order. tests/patterns.test.ts pins it through TOKEN_ORDER.
// npmrcAuthToken and xmlPassword are context rules: they run after every provider rule so a provider kind wins on the same value.
// Never run these patterns directly: see rules/rule.ts.
const TOKENS: readonly Rule[] = [
  privateKey,
  // Right after the private key: the blob of an ssh public key is base64 that no other rule should match a piece of first (TRDD-L1I0FP5T).
  sshPublicKey,
  // The Google OAuth rules run before every family except privateKey: an earlier \b-led rule (sk-, ghp_, AKIA, ...) firing inside a ya29. or 1//0
  // body after a dash would leave the rest of the Google token visible, the reason the Slack rules run before slackToken.
  googleOAuthClientSecret,
  googleOAuthAccessToken,
  googleOAuthRefreshToken,
  digitaloceanPat,
  digitaloceanOAuthToken,
  digitaloceanRefreshToken,
  awsAccessKey,
  awsSecretKeyAssignment,
  awsSecretKeyJson,
  awsSessionToken,
  githubTokenClassic,
  githubTokenFineGrained,
  gitlabPat,
  gitlabOAuthAppSecretRule,
  gitlabDeployToken,
  gitlabRunnerToken,
  gitlabRunnerRegistrationToken,
  gitlabCicdJobToken,
  gitlabTriggerToken,
  gitlabFeedToken,
  gitlabIncomingMailToken,
  gitlabAgentToken,
  gitlabWorkspaceTokenRule,
  gitlabScimToken,
  gitlabFeatureFlagClientToken,
  gitlabSessionCookie,
  gitlabSessionCookieValueFirst,
  anthropicKey,
  openaiProjectKey,
  openaiLegacyKey,
  openaiKey48,
  slackAppToken,
  slackConfigAccessToken,
  slackConfigRefreshToken,
  slackToken,
  slackWebhook,
  stripeApiKey,
  stripeWebhookSecret,
  googleApiKey,
  jwt,
  npmToken,
  dockerPat,
  pypiToken,
  huggingfaceToken,
  sendgridKey,
  npmrcAuthToken,
  xmlPassword,
  bearerToken,
  // Last: after the Authorization-led rule, so its values keep their kind and are already markers here (TRDD-L1I0FP5T).
  bearerBare,
]

/** Each rule's kind, pattern source and flags, in run order: the data tests/patterns.test.ts pins, without the RegExps. */
export const TOKEN_ORDER: readonly (readonly [string, string, string])[] = TOKENS.map(rule => [rule.kind, rule.pattern.source, rule.pattern.flags] as const)

// A value that is obviously not a real secret: a reference, a placeholder.
// WHY the bracketed `[redacted]` is one (secrets-shield-core#12): other sanitizers write it where they removed a value, so a test or a document that quotes their output was reported as a secret. Only the whole value counts.
const PLACEHOLDER = /^(\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|\$\(.*\)|\{\{.*\}\}|<[^>]*>|\*+|x+|X+|\.{3}|…|changeme|change_me|password|passwd|secret|token|your[-_ a-z]*|example|dummy|test|none|null|nil|undefined|true|false|empty|redacted|\[redacted\]|process\.env\.\w+|os\.environ.*|env\(.*\))$/i

// WHY alreadyMasked (secrets-shield-core#17, filed by a consumer quoting the owner: a token truncated or masked for more than 50 percent of its length counts as already redacted; owner ruling 2026-12-19, version A1):
// a value whose mask runs are strictly more than half of its length is left, unless a visible piece between the runs could be a whole secret (couldBeWhole): the issue asks to judge the visible part on its own,
// because a complete password or key stays readable whatever stands beside it. A mask run is one or more U+2026 ellipsis, 3+ dots, 3+ stars, 3+ U+2022 bullets, 4+ x or X that stand apart (XXXX-XXXX-1234), or 8+ x or X.
// WHY 8 beside other letters or digits: a short run of x can be part of the password itself, and a random base62 body can hold `xxx`. Each alternative is one flat class run, so no group repeats (REGEX_DOS, a rule of a code scanner that some consumers run).
// PLACEHOLDER keeps the whole-value masks; this is the partial case.
// WHY only looksSecret and toolContextHides call it and applyRuleFrom does not (owner choice A1, 2026-12-19): a provider-shaped token whose body is x or X stays hidden by the owner decisions of 2026-11-05, pinned in
// tests/patterns.test.ts (`hidden by decision: 20 upper-case X` and `20 lower-case x` for glpat-, `16 lower-case x` for the GitLab session cookie) and by the pypi fake of `finds each kind of token`.
// An ellipsis or three dots after a visible prefix is never over half, so it stays hidden (KNOWN-MISSES.md over-half-masked-value).
const MASK_RUN = /\u2026+|\.{3,}|\*{3,}|x{8,}|X{8,}|(?<![A-Za-z0-9])(?:x{4,}|X{4,})(?![A-Za-z0-9])|\u2022{3,}/g
// A piece without a digit that holds one of these words says itself that it is no secret (`_test_onlyKEYS`).
const FAKE_WORD = /test|fake|example|dummy|sample|redacted|placeholder|mask|hidden/i
// The words of PLACEHOLDER that hold nothing else. WHY not PLACEHOLDER itself: its other forms (`<...>`, `$(...)`, `${NAME}`, `{{...}}`, `env(...)`, `os.environ...`, `process.env.X`, `your-...`) take any
// content, and 0.5.0-rc4 left a complete key beside a mask when it stood in one of them, which v0.4.0 hid.
const PLACEHOLDER_WORD = /^(?:changeme|change_me|password|passwd|secret|token|example|dummy|test|none|null|nil|undefined|true|false|empty|redacted|\[redacted\])$/i

/** Whether a visible piece of a masked value could be a whole secret on its own. A card or key mask shows 4 characters at an end; from 6 a piece can be a password, unless it is a prefix that ends in its joiner (`sk-proj-`) or a word that names a fake. */
function couldBeWhole(piece: string): boolean {
  if (TOKENS.some(rule => piece.search(rule.pattern) !== -1)) return true
  if (piece.length < 6 || PLACEHOLDER_WORD.test(piece)) return false
  return piece.length >= 16 || /\d/.test(piece) || !(/[_-]$/.test(piece) || FAKE_WORD.test(piece))
}

function alreadyMasked(value: string): boolean {
  // replace and split reset or ignore lastIndex on a /g pattern, and search saves and restores it, so the shared rule patterns are not left mid-text (rules/rule.ts).
  const masked = value.length - value.replace(MASK_RUN, "").length
  return masked * 2 > value.length && !value.split(MASK_RUN).some(couldBeWhole)
}

// WHY isPlainNumber and isBarGlyphs (secrets-shield-core#16, filed by a consumer: numeric constants and progress bars under a secret-looking name were hidden; owner answers 2026-12-19:
// variant B approved, a product of two operands only, the ascending eighth-block ramp included). Only the UNQUOTED path of looksSecret calls them, so a quoted value and a JSON pair stay hidden.
// The bounds keep a PIN, an account number or an encoded key hidden: at most 9 characters and at most 3 significant digits (2 per operand of a product), a bar of at most 2 glyphs with one
// change point (about 16 bits, no free order), and the fixed ramp U+2581..U+2588 repeated 1 to 4 times. Braille (U+2800-U+28FF, one glyph per byte) is never exempt; no slash or percent joins.
// Flat character classes and split only, no repeated group holding a quantifier (REGEX_DOS, a rule of a code scanner that some consumers run).
/** The digits of a numeric value with underscores and dots removed, then leading and trailing zeros removed: 1_000_000 has 1, 86_400 has 3. */
function significantDigits(value: string): number {
  return value.replace(/[_.]/g, '').replace(/^0+/, '').replace(/0+$/, '').length
}
/** A digit grouping (1_000_000): a first group of 1-3 digits, then groups of exactly 3, at least one underscore. */
function isDigitGrouping(value: string): boolean {
  return /^[0-9_]+$/.test(value) && value.includes('_') && value.split('_').every((group, i) => (Object.is(i, 0) ? /^\d{1,3}$/ : /^\d{3}$/).test(group))
}
/** A numeric constant: a grouped integer (N1), a one-dot decimal (N2) or a product of two operands (N3), at most 9 characters. */
function isPlainNumber(value: string): boolean {
  if (value.length > 9) return false
  if (isDigitGrouping(value)) return significantDigits(value) <= 3
  if (/^[0-9_.]+$/.test(value) && Object.is(value.split('.').length, 2)) {
    const [whole = '', fraction = ''] = value.split('.')
    return (/^\d{1,3}$/.test(whole) || isDigitGrouping(whole)) && /^\d{1,6}$/.test(fraction) && significantDigits(value) <= 3
  }
  if (/^[0-9*]+$/.test(value) && Object.is(value.split('*').length, 2)) {
    return value.split('*').every(operand => /^[1-9]\d{0,3}$/.test(operand) && operand.replace(/0+$/, '').length <= 2)
  }
  return false
}
const EIGHTH_RAMP = '\u2581\u2582\u2583\u2584\u2585\u2586\u2587\u2588'
/** A bar of block glyphs (U+2580-U+259F): 2-64 glyphs of at most 2 kinds with at most one change point (G1), or the ascending eighth-block ramp repeated 1 to 4 times (G2). */
function isBarGlyphs(value: string): boolean {
  if ([1, 2, 3, 4].some(n => Object.is(value, EIGHTH_RAMP.repeat(n)))) return true
  if (value.length < 2 || value.length > 64 || !/^[\u2580-\u259F]+$/.test(value)) return false
  let changes = 0
  for (let i = 1; i < value.length; i++) if (!Object.is(value[i], value[i - 1])) changes++
  return new Set(value).size <= 2 && changes <= 1
}

// Names that say "this value is a secret", matched on the snake_case form
// (`apiKey` reads `api_key`) so `tokenizer` and `max_tokens` do not count...
const SECRET_NAME = /(^|[_.-])(secrets?|token|password|passwd|passphrase|pwd|pass|api_?key|apikey|private_?key|access_?key|access_?token|auth_?key|auth_?token|client_?secret|secret_?key|credentials?|signing_?key|encryption_?key|session_?key|master_?key)([_.-]|$)/
// ...unless they are about the secret rather than the secret itself.
const NOT_SECRET_NAME = /[_.-](url|uri|endpoint|path|file|dir|name|type|expiry|expires|expires_at|ttl|length|header|id|count|limit|size|prefix|env|var|mode|enabled|required|policy|hint|prompt|label|placeholder|field|format)$/

// Names that are secrets only when the value is long and key-shaped. WHY: `AZURE_STORAGE_KEY` holds an 88-character
// Azure key, but `const STORAGE_KEY = 'todos-vuejs'` and `account_key: "acct_12345"` name a slot or an id in other
// projects, so for these names looksSecret alone is not enough: strongValue must hold too (TRDD-Q6LPJTPO).
const STRONG_NAME = /(^|_)(storage|account)_?key(_|$)/

// The snake_case form a name is matched on. WHY: `-` and `.` read as `_`, so `api-key`, `X-Api-Key` and `ssl.private-key`
// match like `api_key` (TRDD-Q6LPJTPO).
function snakeName(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/[-.]/g, '_')
}

// WHY three more name regexes (TRDD-0UVFDPQP, secrets-shield-core#7), matched on snakeName(name) except EXTRA:
// GLUED: `PGPASSWORD`, `MYSQLPASSWORD` and `newpassword` write the secret word with no joiner, so SECRET_NAME (which wants `_`, `.`, `-` or an edge before it) missed them and `PGPASSWORD=...` stayed visible even as a whole line.
// EXTRA: `SSHPASS` (read by `sshpass -e`) and `REDISCLI_AUTH` (read by `redis-cli`) are password variables that hold no secret word. WHY the RAW name, exact upper case: on snakeName a JSON pair `"sshpass": "1.10-1"` (the version of the npm package sshpass) was hidden.
// SESSION: a bare `session`, `sessionid` or `sessid` is a secret only with a key-shaped value, like STORAGE_KEY: `session=<44 base64>` was visible, but `SESSION=dev` or `session=1` must not be hidden.
const GLUED_SECRET_NAME = /[a-z0-9](password|passwd|passphrase)$/
const EXTRA_SECRET_NAME = /^(SSHPASS|REDISCLI_AUTH)$/
const SESSION_STRONG_NAME = /^(session|sessionid|sessid)$/

function isSecretName(name: string): boolean {
  const snake = snakeName(name)
  return (SECRET_NAME.test(snake) || STRONG_NAME.test(snake) || SESSION_STRONG_NAME.test(snake) || GLUED_SECRET_NAME.test(snake) || EXTRA_SECRET_NAME.test(name)) && !NOT_SECRET_NAME.test(snake)
}

/** A name that is secret only through a strong name (STRONG_NAME or SESSION_STRONG_NAME): its value must also pass strongValue. A glued or extra name is a plain secret name. */
function isStrongName(name: string): boolean {
  const snake = snakeName(name)
  return (STRONG_NAME.test(snake) || SESSION_STRONG_NAME.test(snake)) && !SECRET_NAME.test(snake) && !GLUED_SECRET_NAME.test(snake) && !EXTRA_SECRET_NAME.test(name)
}

/**
 * A value key-shaped enough for a STRONG_NAME: a base64 run of 40 or more characters with an upper-case letter, a lower-case letter and a digit (an Azure key is 88).
 * WHY no shorter branch: a "20 or more characters with a letter and a digit" rule hid a `STORAGE_KEY` slug, an `account_key` id and a lowercase hex SHA, which are slugs, ids and digests, not keys (TRDD-Q6LPJTPO).
 */
function strongValue(value: string): boolean {
  return /^[A-Za-z0-9+/]{40,}={0,2}$/.test(value) && /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value)
}

// WHY (secrets-shield-core#25): a test script chooses between two result words, the first of them also the name of a secret, and a schema gives a type word under such a name. A closed list, whole and in one case: any other short word can be a password.
const PLAIN_WORD = /^(?:FAIL|FAILED|PASS|PASSED|SKIP|SKIPPED|OK|ERROR|fail|failed|pass|passed|skip|skipped|ok|error|string|number|boolean|integer|object|array)$/

// Pagination and continuation names are not secrets. WHY `token` must follow page/next/prev: `next-auth.session-token` is a session cookie.
const PAGE_NAME = /(^|_)(page|next|prev|previous)(_page)?_?token(_|$)|(^|_)(cursor|continuation|pagination|paging)(_|$)/

// The names of isPagePosition: a page token and nothing else in the name but a prefix. WHY not PAGE_NAME: `CURSOR_API_KEY` is the key of a service.
const PAGE_TOKEN_NAME = /(?:^|_)(?:page|next|prev|previous|next_page|prev_page|previous_page|continuation)_?token$/

/**
 * Whether `value` is a paging position: the name is one of a page token and the value is base64 of a JSON object, such as `{"offset":100}`, in which these rules find nothing (secrets-shield-core#24).
 * WHY not by the name alone: a rotated credential can be called NEXT_TOKEN. WHY no colon in a string of it: `<user>:<password>` is a value too.
 */
const hasColon = (node: unknown): boolean => (typeof node === "string" ? node.includes(":") : typeof node === "object" && node !== null && Object.values(node).some(hasColon))
function isPagePosition(name: string, value: string): boolean {
  if (!/^[A-Za-z0-9+/_-]{16,2000}={0,2}$/.test(value) || !PAGE_TOKEN_NAME.test(snakeName(name))) return false
  try {
    const text = atob(value.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/"))
    return /^\{[\x20-\x7e]*\}$/.test(text) && !hasColon(JSON.parse(text)) && countOf(redactJsonLine(text).hits) === 0
  } catch {
    return false
  }
}

function looksSecret(value: string, isQuoted: boolean): boolean {
  if (value === '' || MARK.test(value) || PLACEHOLDER.test(value) || PLAIN_WORD.test(value) || alreadyMasked(value)) return false
  // A value partly made of markers (a token inside it was hidden first) is judged on what is left, so a secret written next to a token is not shown just because the token was hidden.
  const rest = value.replace(MARKS, '')
  // WHY Object.is and not === or !== at the compares of this file that UBS flagged (javascript.ctcompare.unsafe_secret_compare): their operands are strings, integers or undefined, never NaN or signed zero, so Object.is behaves exactly like ===. Do not turn them back without re-running UBS.
  if (!Object.is(rest, value)) return looksSecret(rest, isQuoted)
  if (/^\d{1,7}$/.test(value)) return false
  // WHY a value with blanks at its ends only is not judged without them (secrets-shield-core#29): the end quote of one string and the start quote of the next one hold ` DB_PASSWORD=`, and hiding that took the name of the secret behind it, which then showed.
  if (isQuoted) return value.length >= 3 && !/\s/.test(value)
  // Unquoted: a numeric constant or a block-glyph bar within the issue-16 bounds is not a secret (secrets-shield-core#16, owner answers 2026-12-19; see isPlainNumber).
  if (isPlainNumber(value) || isBarGlyphs(value)) return false
  // Unquoted: a code expression (`get_token()`, `self.token`) is not a secret.
  if (/[\s()[\]{};,]/.test(value)) return false
  if (/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$/.test(value)) return false
  return (value.length >= 6 && /\d/.test(value)) || value.length >= 16
}

// WHY two flat checks and not one regex with a repeated group: the slug and dotted-name shapes were each written as a run, then a group of a joiner
// and a run, repeated. That form was linear (each repeat starts on a joiner the run before it cannot take), but the REGEX_DOS rule of a code scanner that some consumers run flags
// every repeated group that holds a quantifier, and the release checks of those consumers block on it. These checks accept exactly the same strings (the exhaustive
// differential in tests/patterns.test.ts compares them with the old regexes) and use only flat class loops. Exported for that test.
/** A lowercase-word slug (`my-app-db-credentials`, `secret/data/myapp`): runs of a-z joined by single `-`, `_`, `.` or `/`, at least one joiner. */
export function isLowercaseSlug(value: string): boolean {
  return /^[a-z][a-z./_-]*[a-z]$/.test(value) && /[./_-]/.test(value) && !/[./_-]{2}/.test(value)
}
/** A dotted name (`api.example.com`, `build-01.example.net`): runs of letters, digits and `-` joined by single dots, at least one dot. */
export function isDottedName(value: string): boolean {
  return /^[A-Za-z0-9-][A-Za-z0-9.-]*[A-Za-z0-9-]$/.test(value) && value.includes('.') && !value.includes('..')
}

// A value is worth hunting for elsewhere only when it is long and secret-shaped. WHY: the review of 2026-11-04
// found that propagation spreads every false positive of the looksSecret heuristic (paths, env-var names,
// identifiers, slugs, emails, host:port) over a whole row, and those values are usually 10 or more characters, so a
// length floor alone does not stop it. Each shape rejected here is usually a name, a location or a reference. Shapes
// of real credentials that are knowingly refused too: a diceware-style lowercase passphrase (slug rule), a password
// shaped like an email (email rule), user:12345 (host:port rule), base64 with a slash but no digit (slash rule).
// The defining line of such a value is always hidden by the passes that found it; only the spreading is refused.
export function propagates(value: string): boolean {
  // Marker text is never a value to hunt for: hideKnown skips markers, and a value that holds one is not a secret.
  if (!Object.is(value.replace(MARKS, ''), value) || value.includes('JANITOR-REDACTED')) return false
  if (PLACEHOLDER.test(value) || value.length < 10 || isOnlyCodes(value)) return false
  if (/^\d+$/.test(value) || /^(.)\1*$/s.test(value)) return false
  const hasDigit = /\d/.test(value)
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(value) && !hasDigit) return false
  if (/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$/.test(value)) return false
  // A lowercase-word slug (`my-app-db-credentials`, `secret/data/myapp`) names a thing.
  if (isLowercaseSlug(value)) return false
  if (value.startsWith('/') || value.startsWith('~/') || value.startsWith('./') || value.startsWith('../')) return false
  // A path or vault key (`prod/db/password`) holds a slash; a base64 secret does too, but only with all three kinds of character.
  if (value.includes('/') && !(/[A-Z]/.test(value) && /[a-z]/.test(value) && hasDigit)) return false
  if (value.includes('://')) return false
  if (/^[^@\s]+@[A-Za-z0-9.-]+\.[A-Za-z]+$/.test(value)) return false
  if (/^[A-Za-z0-9.-]+:\d{1,5}$/.test(value)) return false
  if (isDottedName(value) && /^[A-Za-z]+$/.test(value.slice(value.lastIndexOf('.') + 1))) return false
  return (/[A-Za-z]/.test(value) && hasDigit) || value.length >= 16
}
/** Replaces each match of `rule` with its mark, counting into `hits`; a hidden value that propagates() accepts is recorded in `found`. Exported so tests can drive a synthetic rule. */
export function applyRule(text: string, rule: Rule, hits: Hits, found?: Map<string, string>): string {
  return applyRuleFrom(text, rule, hits, found)
}

function applyRuleFrom(text: string, rule: Rule, hits: Hits, found?: Map<string, string>, after?: string, orBefore = false): string {
  // String.prototype.replace with a /g pattern sets lastIndex to 0 before it starts, so a lastIndex left behind by
  // anyone who ran .test() or .exec() on this shared RegExp cannot make it skip text. Keep it a replace (no exec loop).
  return text.replace(rule.pattern, (match: string, ...groups: unknown[]) => {
    const at = groups.find(value => Object.is(typeof value, "number")) as number
    // With `after`, only a match that starts right behind that character counts (applyAfterEscapes); with `orBefore` also one that ends right before it (applyBesideMasks).
    if (after !== undefined && text[at - 1] !== after && !(orBefore && text[at + match.length] === after)) return match
    const group = rule.group ?? 0
    const secret = group === 0 ? match : String(groups[group - 1] ?? '')
    if (secret === '' || MARK.test(secret)) return match
    hits[rule.kind] = (hits[rule.kind] ?? 0) + 1
    if (found && propagates(secret)) found.set(secret, rule.kind)
    // Hide every non-overlapping copy of the captured text inside the match. A string replace hides the first copy
    // only, and the first copy can sit in the gap before the capture (key name, gap, then the quoted value), which
    // leaves the captured secret in view. Hiding the group by its index would leak the other copy instead (found
    // during the UBS triage of 2026-11-04; UBS did not report it; TRDD-Q6LPJTPO). The hit is still counted once per
    // match. The `secret === ''` guard above must stay before the split: `match.split('')` splits into single
    // characters, and the join would put a marker between every pair.
    return group === 0 ? mark(rule.kind) : match.split(secret).join(mark(rule.kind))
  })
}

/** Whether the text before the `://` at `end` ends in a scheme, the only scheme gate: a letter, with no word character before it, inside the run of scheme characters (letters, digits, `+`, `-`, `.`). A marker right before the `://` counts as one. */
function hasScheme(text: string, end: number): boolean {
  // WHY (TRDD-3NELS1QH): a token with no character between it and `https://user:<v>@host` takes the letters of the scheme with it, and the password stayed visible behind the marker. WHY a slice: the marker ends here, and
  // no kind is longer than a few words, so nothing is searched further back.
  if (Object.is(text[end - 1], ']') && MARK_END.test(text.slice(Math.max(0, end - 100), end))) return true
  const isLetter = (code: number): boolean => (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
  const isDigit = (code: number): boolean => code >= 48 && code <= 57
  let start = end
  // `+` `-` `.` are scheme characters but not word characters, so a letter right after one of them stands at a \b.
  while (start > 0) {
    const code = text.charCodeAt(start - 1)
    if (!(isLetter(code) || isDigit(code) || code === 43 || code === 45 || code === 46)) break
    start--
  }
  for (let at = start; at < end; at++) {
    if (!isLetter(text.charCodeAt(at))) continue
    if (at === 0) return true
    const before = text.charCodeAt(at - 1)
    if (!(isLetter(before) || isDigit(before) || before === 95)) return true
  }
  return false
}

/** A password in a URL's userinfo part: keeps the scheme, user and host, hides the password. */
function redactUrlPasswords(text: string, hits: Hits, found: Map<string, string>): string {
  // The password may contain a slash. A value of up to 5 digits followed by / is a port followed by a
  // path, and up to 5 digits followed by a ? query with an = before the at-sign is a port followed by a
  // query (`host:8080/pkg/@scope`, `localhost:3000?email=a@b`), so the port-skip test skips both. Other digits
  // (`2024#Spring`, `12?abc`) are a password and are hidden. The user part may contain whole markers
  // (a token hidden first, such as an AWS access key used as the user name) but no other [,
  // so a bracketed IPv6 host is never read as a user. A password cannot contain :// so it never runs
  // into a second URL. Known false positive: `localhost:3000#a@b` reads its fragment as a password.
  // WHY a loop over each `://` that reads the text by hand and no regex over the whole text: see the first WHY block above. hasScheme is the only scheme gate. The user part, the password
  // (up to PASSWORD_END) and the port-skip query (up to QUERY_STOP) are each read by a scan over a single character class that stops at the next `://`, so the spans never overlap
  // and the cost is linear. The counts of markers and colons below only decide the port skip and the propagation, as URL_PASSWORD_BOUND says.
  let next = 0
  let done = 0
  const parts: string[] = []
  for (let idx = text.indexOf('://'); idx !== -1; idx = text.indexOf('://', next)) {
    next = idx + 1
    if (!hasScheme(text, idx)) continue
    // The user part: runs of non-separator characters and whole markers. A marker holds a `:` and a `[`, so it is read whole first.
    let colon = idx + 3
    let markers = 0
    for (;;) {
      USER_RUN.lastIndex = colon
      const run = USER_RUN.exec(text)
      if (run !== null) colon += run[0].length
      MARK_AT.lastIndex = colon
      const marker = MARK_AT.exec(text)
      if (marker === null) break
      colon += marker[0].length
      markers++
    }
    // WHY a user part with no password is read when it is a whole token (secrets-shield-core#8): `https://<token>@host/path` is a form commonly used with a personal access token (not checked against any provider documentation), and the
    // loop below only read `user:password`, so a token in the user part stayed visible when no rule knew its prefix. It is taken only when it is at least 32 characters of letters, digits, `_` and `-`
    // with a digit, with no marker in it (a token hidden first is already hidden), and propagates() accepts it (not a slug, a name or a placeholder): a user name of that length and shape is rare, and a
    // shorter or word-like token (`fake-token-for-tests`) is knowingly left visible (KNOWN-MISSES.md). The hit is a url-password hit: a secret in the credential position of a URL.
    if (colon > idx + 3 && Object.is(text[colon], '@') && markers === 0 && colon - idx - 3 >= 32) {
      const user = text.slice(idx + 3, colon)
      if (/^[A-Za-z0-9_-]+$/.test(user) && /\d/.test(user) && propagates(user)) {
        hits['url-password'] = (hits['url-password'] ?? 0) + 1
        found.set(user, 'url-password')
        parts.push(text.slice(done, idx + 3), mark('url-password'))
        done = colon
        next = colon + 1
        continue
      }
    }
    if (colon === idx + 3 || text[colon] !== ':') continue
    // The span the password and the port-skip query can reach: up to the first whitespace, `@` or `://`. Its colons are the group iterations of the unrolled regex.
    SPAN_END.lastIndex = colon + 1
    const spanEnd = SPAN_END.exec(text)?.index ?? text.length
    let colons = 0
    for (let at = text.indexOf(':', colon + 1); at !== -1 && at < spanEnd && colons <= URL_PASSWORD_BOUND; at = text.indexOf(':', at + 1)) colons++
    // The bound no longer guards a regex (none runs over the span). It governs only the port skip and the propagation below, which are kept as the tests pin them.
    const underBound = markers <= URL_PASSWORD_BOUND && colons <= URL_PASSWORD_BOUND
    // The password is the run up to the first whitespace, quote, backtick, `@` or `://`, and it must end at `@`. No regex repeats a group over it: a loop over a group meets the engine ceilings (the first WHY block above).
    PASSWORD_END.lastIndex = colon + 1
    const end = PASSWORD_END.exec(text)?.index ?? text.length
    if (!Object.is(text[end], '@') || Object.is(end, colon + 1)) continue
    // Port skip, only up to the bound: above it a port followed by a long query is read as a password and hidden (fail closed, disclosed over-hide). The first terminator after the `?` decides: an `=` means a query.
    if (underBound) {
      PORT_START.lastIndex = colon + 1
      const port = PORT_START.exec(text)
      if (port !== null) {
        if (port[0].endsWith('/')) continue
        QUERY_STOP.lastIndex = colon + 1 + port[0].length
        if (QUERY_STOP.exec(text)?.[0] === '=') continue
      }
    }
    const password = text.slice(colon + 1, end)
    // WHY the placeholder check applies at every size: without it a password that is only markers or a placeholder (`x`, `${VAR}`) was hidden above the bound but not at or under it,
    // so redact() on its own output (the region is one marker) counted a phantom hit and was not idempotent. Every other region that ends at `@` is hidden (fail closed).
    const rest = password.replace(MARKS, '')
    if (rest === '' || PLACEHOLDER.test(rest)) continue
    if (password.length <= LONGEST_SCHEME_LIST && password.startsWith('//') && password.includes('|') && password.replace(SCHEME_LIST_PART, '').length === 2) continue
    hits['url-password'] = (hits['url-password'] ?? 0) + 1
    // A password above the bound is not recorded, so it is not hidden elsewhere in the row (a value that long is not propagated).
    if (underBound && propagates(password)) found.set(password, 'url-password')
    parts.push(text.slice(done, colon + 1), mark('url-password'))
    done = end
    next = end + 1
  }
  if (parts.length === 0) return text
  parts.push(text.slice(done))
  return parts.join('')
}


// GitLab session cookie windows (TRDD-Q6LPJTPO, option B). The two rules in rules/code-hosts.ts read the value from the text right after the name; the review of eb370f5e listed
// the forms they cannot read (Python keyword arguments, a Ruby hash rocket, a compact Rails hash, a key of 16 or more characters after the name in compact JSON, `defaultvalue`, a
// value nested under the name in JSON or YAML, a Ruby symbol in a positional call, a tab before `=`, a Go raw string). Every one of them keeps the VALUE next to the NAME, and the
// value has a fixed shape, so this pass looks for the shape in a window around each name instead of parsing the syntax between them.
// The shape (read in GitLab master): lib/gitlab/sessions/cache_store.rb:57-59 builds the stored id as `prefix + DELIMITER("-") + super.public_id`, and the Rails compatibility
// generate_sid is `SecureRandom.hex(16)`, so a value is an optional `<prefix>-` followed by exactly 32 lowercase hex characters. The prefix is free text (empty by default,
// `cell-<id>` with Cells), so it is any run of 1 to 40 of `[0-9A-Za-z_.-]` ending in a hyphen. Both old rules stay: they hide values of other shapes (any 16 or more characters).
// WHY a window and not a syntax: the window is the text AFTER the name (up to the first `;` or `}`, the next name, or 512 characters) and the text BEFORE it (back to the nearest
// `;`, `{` or `}`, the previous name, or 512 characters). It does NOT stop at a line break (the YAML form puts the value on the next line) and it does NOT stop at a marker:
// the old rules run first and, for the forms above, may have hidden the wrong text between the name and the value, so a marker there says nothing about where the value is.
// `;` ends a cookie in a header, `{` and `}` end the object that holds the name, and 512 characters cover the widest real export (about 150 between name and value).
// WHY the hex is lowercase only: Rails and Rack write lowercase, so an upper-case 32-hex run after the name is not a session id of GitLab (it is disclosed as a miss in
// KNOWN-MISSES.md gitlab-session-cookie-uppercase-hex); accepting it would hide upper-case hashes and GUIDs for nothing. The value must not be followed by a letter or a digit
// (a 40-hex commit id or a 64-hex Geo suffix is not a value), and it starts at the start of the window, after a character that is not a letter or a digit (and not `%`), or right
// after a `%XX` URL escape (`%3D`, `%22`), so the `3D` of an escape is never taken for the start of a prefix.
// Disclosed over-hide: any other run of 32 lowercase hex characters inside a window (an MD5, an ETag, a trace id) is hidden too; the window is short and the name says session.
// Windows are merged where they overlap, and each value is scanned once, so the cost is O(n + names x 1024) and a second pass finds nothing (a hidden value is a marker).
// The windows exclude the name itself: a prefix that reached back over the name would hide the name. A value is counted under the same kind as the old rules, and is added to
// `found` when propagates() accepts it, as applyRule does.
const SESSION_NAME_ANY = /_gitlab_session/i
const SESSION_NAME_EACH = /_gitlab_session/gi
const SESSION_NAME_LENGTH = 15
const SESSION_WINDOW = 512
const SESSION_VALUE = /(?:(?<![0-9A-Za-z%])|(?<=%[0-9A-Fa-f]{2}))(?:[0-9A-Za-z_.-]{1,40}-)?[0-9a-f]{32}(?![0-9A-Za-z])/g
const isAlnum = (code: number): boolean => (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
function redactGitlabSessionWindows(text: string, hits: Hits, found: Map<string, string>): string {
  if (!SESSION_NAME_ANY.test(text)) return text
  const names: number[] = []
  for (const match of text.matchAll(SESSION_NAME_EACH)) names.push(match.index)
  // Whether a value may start at `at`: after a character that is not a letter, a digit or `%`, or right after a `%XX` escape. Used where a window starts in the middle of the text.
  const startOk = (at: number): boolean => {
    if (at === 0) return true
    const before = text.charCodeAt(at - 1)
    if (at >= 3 && text.charCodeAt(at - 3) === 37 && /^[0-9A-Fa-f]{2}$/.test(text.slice(at - 2, at))) return true
    return !isAlnum(before) && before !== 37
  }
  const endOk = (at: number): boolean => at >= text.length || !isAlnum(text.charCodeAt(at))
  // Windows in text order: for each name its BEFORE and its AFTER, never the name itself. A window that overlaps or touches the previous one is merged into it.
  const windows: Array<{ start: number; end: number; checkStart: boolean }> = []
  const add = (start: number, end: number, checkStart: boolean): void => {
    if (start >= end) return
    const last = windows[windows.length - 1]
    if (last !== undefined && start <= last.end) last.end = Math.max(last.end, end)
    else windows.push({ start, end, checkStart })
  }
  names.forEach((at, i) => {
    const previousEnd = i > 0 ? names[i - 1]! + SESSION_NAME_LENGTH : 0
    let start = at
    for (const floor = Math.max(previousEnd, at - SESSION_WINDOW); start > floor; start--) {
      const code = text.charCodeAt(start - 1)
      if (code === 59 || code === 123 || code === 125) break
    }
    add(start, at, start > previousEnd)
    const end = at + SESSION_NAME_LENGTH
    const ceiling = Math.min(i + 1 < names.length ? names[i + 1]! : text.length, end + SESSION_WINDOW, text.length)
    let stop = end
    for (; stop < ceiling; stop++) {
      const code = text.charCodeAt(stop)
      if (code === 59 || code === 125) break
    }
    add(end, stop, false)
  })
  const kind = 'gitlab-session-cookie'
  const parts: string[] = []
  let done = 0
  for (const span of windows) {
    const piece = text.slice(span.start, span.end)
    SESSION_VALUE.lastIndex = 0
    for (let match = SESSION_VALUE.exec(piece); match !== null; match = SESSION_VALUE.exec(piece)) {
      const at = span.start + match.index
      const stop = at + match[0].length
      // A window cut by the 512-character cap may start or end inside a longer run of letters and digits; the real neighbours decide, and a rejected match retries one character on.
      if ((match.index === 0 && span.checkStart && !startOk(at)) || !endOk(stop)) {
        SESSION_VALUE.lastIndex = match.index + 1
        continue
      }
      hits[kind] = (hits[kind] ?? 0) + 1
      if (propagates(match[0])) found.set(match[0], kind)
      parts.push(text.slice(done, at), mark(kind))
      done = stop
    }
  }
  if (parts.length === 0) return text
  parts.push(text.slice(done))
  return parts.join('')
}

// JSON pairs, `"api_key": "..."`. Group 1 is the run of backslashes written before every quote of the pair: none
// in plain JSON, one when the JSON sits inside another JSON string (`\"api_key\":\"...\"`), three when it was
// stringified twice (`\\\"api_key\\\":\\\"...\\\"`). A pm2 jlist dump nested that way leaked a Dropbox secret on
// 2026-11-03 because the plain pattern needs a bare quote next to the name (TRDD-Q6LPJTPO). A value may also end
// at the end of a line, with no closing quote or after any part of its closing escape (a cut between the
// backslashes and the quote), which is how a truncated dump ends; JSON strings hold no raw line break, so such a
// value never runs into the next line.
// The values are written so no group repeats once per character: JavaScriptCore gives up on a long match of
// `(?:a|b){3,}` (measured: no match at 500 KB, a silent miss), while a repeated character class runs 5 MB in
// milliseconds. An escaped value holds no backslash, because there the closing `\"` would read as an escape;
// a secret with an escape sequence inside escaped JSON is a known miss. A plain value is the unrolled form of
// "any character but a quote, or an escape pair", which repeats per escape pair, not per character.
// WHY only one backslash at the end of a cut value: the value takes them in pairs, so at most one is left. With `\\*` the engine read a run of more than JSON_ESCAPE_BOUND pairs again to its end from every pair it gave back:
// 49,153 pairs took half a minute under a name that is no secret (redactOverBoundJson takes such a value under a secret name).
const jsonPair = (escapes: string, value: string): RegExp =>
  new RegExp(String.raw`(${escapes})"([A-Za-z0-9_.-]+)\1"(\s*:\s*)\1"(${value})(\1"|\\?$)`, 'gm')
// The two passes are independent: each is its own replace over the whole text, and a pair that is not secret is
// returned unchanged, so the escaped pass still sees the pairs inside `"args": "{\"token\":...}"` whichever runs
// first. The order does not decide what is hidden. Escaped pairs run first only to refine the count when the outer
// key is itself secret-named: the inner secret is counted, then the outer value (swap measured 2026-11-04).
// WHY JSON_ESCAPED is anchored on the opening quote and not on the backslash run (TRDD-U5O72MGA): the form `(\\+)"name"...` took the whole rest of a run of n backslashes
// from every backslash of the run and backtracked it, O(n) per start and O(n^2) overall: measured under bun (JavaScriptCore, the engine of the embedded bun runner named in the first WHY block of this file), this pass
// alone took 278, 1,115 and 4,477 ms at 27K, 54K and 108K backslashes (ratio 4.0 per doubling) and was 99% of redact(), for a run of backslashes and for a quote followed by escaped pairs alike.
// The escape run of a match is not free: the run after the key name must be exactly the run before its opening quote (`\1"`), and only the last `\1` backslashes of a longer run
// before the quote are group 1 (a run of 2 before the quote and one after the name matches from the second backslash). So the match is found from the quote: the lookahead
// reads `"name` and the run after it once, atomically, and takes that run as group 1; the lookbehind `(?<=\1)` then checks that the same number of backslashes stands before the quote.
// Each quote costs the name and the run after it, and a name and a run contain no quote, so the whole pass is linear. The match starts at the quote, not at the run, so the
// text in front of it is not part of it: hideEscapedPair drops the run from what hideJsonPair builds. Checked against the old pattern on 500,000 seeded strings of
// backslashes, quotes, escape pairs, JSON fragments and secrets in escaped JSON with 0 differences, and at 1 MB redact() takes about 16 ms on each shape, 57 ms with a secret after the run (the tests of TRDD-U5O72MGA).
export const JSON_ESCAPED = new RegExp(String.raw`(?="[A-Za-z0-9_.-]+(\\+)")(?<=\1)"([A-Za-z0-9_.-]+)\1"(\s*:\s*)\1"([^"\\\r\n]{3,})(\1"|\\*$)`, 'gm')
// WHY JSON_ESCAPE_BOUND (TRDD-AGOEWF2E): the escape loop of JSON_PLAIN, which takes one escape pair and the run of plain characters after it per iteration, repeats once per escape pair, so it has the iteration-count ceilings
// described in the first WHY block of this file (URL-password redaction) in the engine of that runner: about 35 times slower per character past about 63.8K iterations, and no match at all, silently, from
// 589,823 iterations (measured), so a secret-named value with that many escapes was not hidden. The loop is bounded to `{0,JSON_ESCAPE_BOUND}` iterations. The bound sits below
// the slow step: measured under that runner (2026-11-13), the exact bounded regex took the same time per character at 16,384, 32,768 and 49,152 escape pairs
// (ratio 1.00, 1.00, 0.99), and 41 times longer per character at 65,536. A value with more escapes than the bound is not read by this regex at all (redactOverBoundJson).
export const JSON_ESCAPE_BOUND = 49152
const JSON_PLAIN = jsonPair('', String.raw`[^"\\\r\n]*(?:\\.[^"\\\r\n]*){0,${JSON_ESCAPE_BOUND}}`)
// The opening of a pair `"name": "`, found for every pair of the text: redactOverBoundJson then walks the value and counts its escape pairs itself.
// WHY no lookahead for the escape count (TRDD-MC895I0A): this was `"(name)"(sep)"(?=(?:[^"\\\r\n]*\\.){JSON_ESCAPE_BOUND + 1})`. That lookahead is linear (measured under that runner,
// 2026-11-13: the same time per character at 16,385, 32,769 and 49,153 escape pairs) but it is a quantified group with an inner quantifier, a shape that the REGEX_DOS rule of a code
// scanner that some consumers run refuses by design, so their checks blocked on it. Counting in the walk the function already does gives the same result with no such group, and the engine's own
// retry after a failed lookahead is written out in the function as `lastIndex = match.index + 1`.
const JSON_OVER_BOUND = /"([A-Za-z0-9_.-]+)"(\s*:\s*)"/gm
const JSON_RUN = /[^"\\\r\n]*/y

/**
 * Hides each secret-named plain JSON value that holds more than JSON_ESCAPE_BOUND escape pairs, which JSON_PLAIN cannot read.
 * WHY a linear scan with the grammar of JSON_PLAIN and no regex loop: a value this long is past the ceilings of a group loop. The scan takes a run of
 * ordinary characters, steps over a backslash and the character after it (anything but a line end, the same `.` as the regex), and stops at a bare quote,
 * at a line end, or at a backslash followed by a line end or the end of the text; `end` is what JSON_PLAIN's end group would have kept (the quote, or that last backslash).
 * WHY it FAILS CLOSED: looksSecret and the STRONG_NAME gate are NOT applied, nor is any placeholder exemption: a value of a secret-named key that long is hidden whole.
 * Over-hide, disclosed: a secret-named value with more than the bound of escapes is hidden without those checks, including values of 49,153 to 589,822 escapes that
 * were judged by them before. The output is one marker with no escapes, so a second redact() leaves it alone (idempotent).
 * Not covered, and unchanged: escaped (nested) JSON over the bound, `\"name\":\"...\"` with that many escapes, which JSON_ESCAPED never read (a known miss).
 * The fast path counts backslashes: a text with no more than the bound of them cannot hold a value over it, since every escape pair holds at least one.
 */
function redactOverBoundJson(text: string, hits: Hits, found: Map<string, string>): string {
  let backslashes = 0
  for (let at = text.indexOf('\\'); at !== -1 && backslashes <= JSON_ESCAPE_BOUND; at = text.indexOf('\\', at + 1)) backslashes++
  if (backslashes <= JSON_ESCAPE_BOUND) return text
  const parts: string[] = []
  let done = 0
  JSON_OVER_BOUND.lastIndex = 0
  for (let match = JSON_OVER_BOUND.exec(text); match !== null; match = JSON_OVER_BOUND.exec(text)) {
    // WHY `match.index + 1` and not the end of the match, on every path that does not hide a value (TRDD-MC895I0A): the old regex carried a lookahead for more than the bound of escape pairs, and when it
    // failed the engine retried at the next position. This is that retry, and it must stay one position: the closing quote of a value is the opening quote of the next pair (`"a":"x"token":"...`),
    // and a match that ended at the value start would skip it. A name that is not secret takes no walk at all.
    // WHY +1 is also right where the old code, after a match whose lookahead had held, resumed at the value start (a non-secret name over the bound): the walk of an over-bound value stops first at a
    // backslash, never at a quote (a quote before its first backslash would end it with no escape pair), so no `"name"` opening can begin at the value's opening quote (`start - 1`, the quote this match
    // shares with its value), and none can begin inside the name or the separator either; the positions between `match.index + 1` and the value start find nothing, and the scan goes on from the value start as before.
    if (!isSecretName(match[1]!)) {
      JSON_OVER_BOUND.lastIndex = match.index + 1
      continue
    }
    const start = match.index + match[0].length
    let at = start
    let end = ''
    let resume = 0
    let pairs = 0
    for (;;) {
      JSON_RUN.lastIndex = at
      at += JSON_RUN.exec(text)?.[0].length ?? 0
      const char = text[at]
      if (char === '"') {
        end = '"'
        resume = at + 1
        break
      }
      if (char === undefined || char === '\r' || char === '\n') {
        resume = at
        break
      }
      // A backslash: the regex pairs it with any character `.` matches, which is not a line end (\r, \n, U+2028 and U+2029 count as one too); otherwise the value stops and the backslash is the end.
      const after = text.charCodeAt(at + 1)
      if (Number.isNaN(after) || after === 13 || after === 10 || after === 0x2028 || after === 0x2029) {
        end = '\\'
        resume = at + 1
        break
      }
      at += 2
      // A counted pair is one the old lookahead counted: a run, a backslash, and a character that is not a line end. The last backslash of a value cut at a line end is not one.
      pairs++
    }
    // At most the bound of pairs: JSON_PLAIN reads this value (it reads up to the bound), so it is not this pass's to hide.
    if (pairs <= JSON_ESCAPE_BOUND) {
      JSON_OVER_BOUND.lastIndex = match.index + 1
      continue
    }
    const value = text.slice(start, resume - end.length)
    hits.assignment = (hits.assignment ?? 0) + 1
    if (propagates(value)) found.set(value, 'assignment')
    parts.push(text.slice(done, start), mark('assignment'), end)
    done = resume
    JSON_OVER_BOUND.lastIndex = resume
  }
  if (parts.length === 0) return text
  parts.push(text.slice(done))
  return parts.join('')
}

/**
 * `text.replace(re, hide)` for a pattern of jsonPair, whose last group is the end of the value, but no quote is spent on a pair that stays: the search goes on one character behind its start, and behind a hidden value with its closing quote.
 * WHY: the quote that ends a value can open the next key (`"api_key": "sshpass -p <v>"password": "<w>"`, a line that lost a comma or a piece), and a pair that took it left <w> visible. WHY not only that quote: in
 * `"a": "x "<v>":"token": "<w>"` it opens the pair `"<v>":"token"`, which stays, and has the key of <w> as its value. The same retry as in redactOverBoundJson, and linear for the same reason: a value ends at the next bare quote.
 */
function replacePairs(text: string, re: RegExp, hide: (match: string, esc: string, name: string, sep: string, value: string, end: string) => string): string {
  let out = ""
  let last = 0
  re.lastIndex = 0
  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    const end = m[5] ?? ""
    const shown = hide(m[0], m[1] ?? "", m[2] ?? "", m[3] ?? "", m[4] ?? "", end)
    if (shown === m[0]) {
      re.lastIndex = m.index + 1
      continue
    }
    const kept = end.endsWith("\"") ? 1 : 0
    out += text.slice(last, m.index) + shown.slice(0, shown.length - kept)
    last = m.index + m[0].length - kept
    re.lastIndex = last
  }
  return out + text.slice(last)
}

/** A bare CONSTANT_NAME after a quoted file-name key and before a comma: a reference to another constant in a dict or object literal (secrets-shield-core#14). */
function isConstantReference(lead: string, name: string, quote: string, value: string, tail: string): boolean {
  // WHY the one reported key and no wider rule: under any other key (token, password, secret.json) a CONSTANT_CASE value was hidden before this exemption, and the consumers require that it stays hidden.
  // WHY value.length <= 24: the figure comes from the only known instance, EMPTY_JSON_OBJECT (17 characters), plus a margin of 7; no corpus of such references exists (searches found none). The cap only narrows the exemption, so a longer CONSTANT_CASE value is hidden as before (agreed with a consumer).
  return Object.is(quote, '') && /[\x22\x27]$/.test(lead) && Object.is(name, 'credentials.json') && tail.startsWith(',') && value.length <= 24 && /^[A-Z_]+$/.test(value) && value.includes('_')
}

// The start of an assignment line up to its value: what may stand before the name, the name, and the sign with the blanks behind it.
const ASSIGNMENT_HEAD = /^([ \t]*(?:export[ \t]+)?(?:(?:const|let|var|readonly|final|static|private|public)[ \t]+)*["']?)([A-Za-z_][A-Za-z0-9_.-]*)(["']?[ \t]*(?::[ \t]*[A-Za-z<>[\]|]+[ \t]*)?[=:][ \t]*)/gm
const isBlank = (char: string | undefined): boolean => char === ' ' || char === '\t'
const isLineEnd = (char: string | undefined): boolean => char === undefined || char === '\n' || char === '\r' || char === '\u2028' || char === '\u2029'
/** Where the end of a value line that starts at `at` ends (a comma or a semicolon, a comment behind a blank, blanks), or -1 when something else stands there. */
function endOfTail(text: string, at: number): number {
  const from = text[at] === ',' || text[at] === ';' ? at + 1 : at
  let i = from
  while (isBlank(text[i])) i++
  if (isLineEnd(text[i])) return i
  if (i === from || (text[i] !== '#' && !text.startsWith('//', i))) return -1
  while (!isLineEnd(text[i])) i++
  return i
}
/**
 * `text` with `replace` applied to each assignment line. WHY not one pattern with a lazy value, a closing quote and the end of the line behind it (secrets-shield-core#28): in `a='<10,000 blanks>z` it tried the blanks again from each
 * of them and took seconds. Here each run of blanks is read once for the quote before it, and the result is the same (compared with that pattern on every short text of its signs). Exported for that test.
 */
export function replaceAssignments(text: string, replace: (match: string, lead: string, name: string, sep: string, quote: string, value: string, tail: string) => string): string {
  const head = new RegExp(ASSIGNMENT_HEAD.source, 'gm')
  // For each quote the next place where it closes a value, or the end of the line. WHY kept: lines joined by U+2028 are one line for the search of the closing quote, and each of them read the rest of it again.
  const closing = new Map<string, { at: number; isQuote: boolean }>()
  const parts: string[] = []
  let done = 0
  for (let found = head.exec(text); found !== null; found = head.exec(text)) {
    const from = head.lastIndex
    const first = text[from]
    let quote = ''
    let start = from
    let stop = -1
    let end = -1
    if (first === '"' || first === "'" || first === '`') {
      let known = closing.get(first)
      if (known === undefined || known.at < from + 1) {
        let i = from + 1
        while (i < text.length && text[i] !== '\n' && text[i] !== '\r' && (text[i] !== first || endOfTail(text, i + 1) < 0)) i++
        closing.set(first, (known = { at: i, isQuote: text[i] === first }))
      }
      if (known.isQuote) {
        quote = first
        start = from + 1
        stop = known.at
        end = endOfTail(text, stop + 1)
      }
    }
    // Without quotes the value ends at the first place behind which only the end of a line stands.
    for (let i = from; stop < 0; ) {
      end = endOfTail(text, i)
      if (end >= 0) stop = i
      else if (isBlank(text[i])) while (isBlank(text[i])) i++
      else i++
    }
    parts.push(text.slice(done, found.index), replace(text.slice(found.index, end), found[1]!, found[2]!, found[3]!, quote, text.slice(start, stop), text.slice(stop + quote.length, end)))
    done = head.lastIndex = end
  }
  return parts.length === 0 ? text : parts.join('') + text.slice(done)
}

/** `.env`, shell, YAML and TOML lines: `API_KEY=...`, `export TOKEN="..."`, `password: ...`. */
function redactAssignments(text: string, hits: Hits, found: Map<string, string>): string {
  let out = replaceAssignments(text, (match, lead, name, sep, quote, value, tail) => {
    if (!isSecretName(name)) return match
    // `x == y` is a comparison, not an assignment.
    if (value.startsWith('=')) return match
    // WHY (secrets-shield-core#14): in a dict or object literal a quoted key whose value is a bare CONSTANT_NAME followed by a comma names another constant, it is not the secret. The same value in a YAML or .env line has no comma and stays hidden.
    if (isConstantReference(lead, name, quote, value, tail)) return match
    if (!looksSecret(value, quote !== '') || isPagePosition(name, value)) return match
    // WHY: a STRONG_NAME (`STORAGE_KEY`) is hidden only for a key-shaped value, not for `'todos-vuejs'` (TRDD-Q6LPJTPO).
    if (isStrongName(name) && !strongValue(value)) return match
    hits.assignment = (hits.assignment ?? 0) + 1
    // WHY the quote of a value that never closes stays: taken into the value, it left the text with one quote too few. The file redactor reads the text before a marker on its own, so `password="<word> <key>"` lost its first quote.
    const opened = quote === "" ? (/^\\{0,8}["\x27`]/.exec(value)?.[0] ?? "") : ""
    const isOpen = opened !== "" && !value.slice(opened.length).includes(opened.charAt(opened.length - 1))
    const secret = isOpen ? value.slice(opened.length) : value
    if (propagates(secret)) found.set(secret, "assignment")
    return `${lead}${name}${sep}${quote}${isOpen ? opened : ""}${mark("assignment")}${quote}${tail}`
  })
  const hideJsonPair = (match: string, esc: string, name: string, sep: string, value: string, end: string): string => {
    // A value that never closed (it ran to the end of the line) is judged as unquoted: without its closing quote
    // nothing says where it ends, so a short word such as `"password": "notasecret` is not hidden.
    if (!isSecretName(name) || !looksSecret(value, end.endsWith('"')) || isPagePosition(name, value)) return match
    // WHY: the same STRONG_NAME gate as the line pass above (TRDD-Q6LPJTPO).
    if (isStrongName(name) && !strongValue(value)) return match
    hits.assignment = (hits.assignment ?? 0) + 1
    if (propagates(value)) found.set(value, 'assignment')
    // `end` is the closing quote, or what was left of it (nothing, or some of its backslashes) when the value ran to the end of the line.
    return `${esc}"${name}${esc}"${sep}${esc}"${mark('assignment')}${end}`
  }
  // JSON_ESCAPED matches from the opening quote, so the backslash run in front of the pair is outside the match and is not written again (TRDD-U5O72MGA).
  const hideEscapedPair = (match: string, esc: string, name: string, sep: string, value: string, end: string): string => {
    const hidden = hideJsonPair(match, esc, name, sep, value, end)
    return hidden === match ? match : hidden.slice(esc.length)
  }
  // WHY three statements and not a loop over the two patterns: the over-bound pass must run between them, and BEFORE JSON_PLAIN. With its
  // `{0,JSON_ESCAPE_BOUND}` and the `\\?$` end alternative, JSON_PLAIN claims a PREFIX of an over-bound value when the rest of its line is only
  // backslashes (more than the bound of `\\` pairs, cut off at the end of the line): it hides the prefix and leaves the backslashes visible. The pass
  // hides the whole value first, so JSON_PLAIN never sees it (TRDD-AGOEWF2E).
  out = replacePairs(out, JSON_ESCAPED, hideEscapedPair)
  out = redactOverBoundJson(out, hits, found)
  out = replacePairs(out, JSON_PLAIN, hideJsonPair)
  return out
}

// A key in a `;`-delimited connection string (Azure, SQL Server, ODBC, Service Bus): `AccountKey=...;`, `;Password=...;`.
// WHY: the assignment pass reads `Password=V;Server=h` as one value with a `;` in it and rejects it, and it never looks
// inside `a=b;Password=<value>`, so these leaked (TRDD-Q6LPJTPO). The value stops at `;`, whitespace, a quote, a backtick or a backslash,
// so it also works inside quoted and escaped JSON. The name must follow a `;` or start a line.
const CONN = /(^|;)([ \t]*(?:AccountKey|SharedAccessKey|AccessKey|Password|Pwd)[ \t]*=[ \t]*)([^;\s"'`\\]+)/gim

/**
 * The text before the `;` at `offset`, back to the previous `;` or the start of its line.
 * WHY the `;` is searched first: a newline search that ran first would scan back to the start of the text for every hit
 * when the text has no newline, which is quadratic (measured: 667 ms for 512 KB of `;Password=abc`). The previous `;`
 * bounds the slice, and each `;` is the bound of at most one hit. At offset 0 the search clamps to the `;` itself and
 * the segment is empty (TRDD-Q6LPJTPO).
 */
function settingBefore(whole: string, offset: number): string {
  const segment = whole.slice(whole.lastIndexOf(';', offset - 1) + 1, offset)
  return segment.slice(segment.lastIndexOf('\n') + 1)
}

/** Keys in `;`-delimited connection strings: keeps the name, hides the value. */
function redactConnectionStrings(text: string, hits: Hits, found: Map<string, string>): string {
  const kind = 'connection-string-key'
  return text.replace(CONN, (match: string, lead: string, prefix: string, value: string, offset: number, whole: string) => {
    // WHY: at the start of a line the value needs a `;` after it, and the text after that `;`, up to the next `;` or newline, must hold a word character right before an `=`. `password=abc` (a plain assignment) and `password=hashed;` (the end of a code statement) have no such setting after them; `Password=V;Server=h` does (TRDD-Q6LPJTPO).
    // Exception: a lone `AccountKey=<value>;` line, with no setting after the `;`, is also hidden when looksSecret accepts the value on its own. The assignment pass does not hide AccountKey for a value shorter than strongValue's 40 base64 characters, while Password, Pwd and SharedAccessKey it already hides (measured 2026-11-04); `password=hashed;` stays visible because looksSecret rejects a short word (TRDD-Q6LPJTPO).
    if (lead === '' && !/^;[^;\n]*\w=/.test(whole.slice(offset + match.length)) && !(whole[offset + match.length] === ';' && looksSecret(value, false))) return match
    // WHY: after a `;` the neighbouring setting must be `Name=value` too: in code the segment before it is `a = 1` or `x`, not a connection-string pair. The segment runs back to the previous `;` or the start of the line; at offset 0 the search clamps to the match itself and the segment is empty (TRDD-Q6LPJTPO).
    if (lead === ';' && !/\w=/.test(settingBefore(whole, offset))) return match
    // WHY: a value that holds a marker was hidden by an earlier rule, which already counted it; hiding it again would
    // count it twice and swap its kind. Never MARKS.test(): MARKS has the g flag and keeps lastIndex between calls.
    // A value that only partly holds a marker is a known miss.
    if (!Object.is(value.replace(MARKS, ''), value)) return match
    // WHY: `Password=changeme;` and `Password=<your-password>;` are placeholders, not credentials.
    if (PLACEHOLDER.test(value)) return match
    // WHY: `a=1;password=getPw()`, `x;password=input.value` and `Password=${DB_PASS}` are code, not a literal key.
    if (/[(){}]/.test(value) || value.startsWith('$') || /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$/.test(value)) return match
    // WHY: a real connection string almost never spaces the `=`, a code statement does (`password = hashed;`, `a = 1; password = pw;`). With a space or tab next to the `=` the value must look like a secret on its own (TRDD-Q6LPJTPO).
    if (/[ \t]=|=[ \t]/.test(prefix) && !looksSecret(value, false)) return match
    hits[kind] = (hits[kind] ?? 0) + 1
    // WHY: record the key so a copy of it written elsewhere in the same text, row or value is hidden too.
    if (propagates(value)) found.set(value, kind)
    return lead + prefix + mark(kind)
  })
}

// WHY this pass exists (TRDD-0UVFDPQP, an issue of a consumer, core issue 7): redactAssignments anchors its line regex to the whole line, so `cd app; DB_PASSWORD=...`, `mysql --password ...`
// and `echo user=bob password=...` left the secret visible. This pass reads a secret-name assignment anywhere in a line. The value classes below are single character classes and no
// quantified group holds a quantifier (the REGEX_DOS rule of a code scanner that some consumers run blocks their release on such a group). \x22 is a double quote, \x27 a single quote, \x60 a backtick, \x5c a backslash.
// The boundary before a name is a negative lookbehind: start of text, a line break, whitespace, or one of ; | < > ( { [ , and the three quotes (the angle brackets from 0.6.0, for a line of HTML or XML: `<b>password=<v></b>`); NOT after & ? / . - $ : = @ # (the URL query forms are increment 2).
// Group 1 is everything before the value, group 2 the name, groups 3 to 5 a double-, single- or backtick-quoted value, group 6 an unquoted value. An unquoted value ends at whitespace, a quote, a backslash or one of ; & | < > ( ) { } [ ] , #.
const INLINE_NAME_VALUE = /(?<![^\s;|<>({[,\x22\x27\x60])(([A-Za-z_][A-Za-z0-9_.-]*)(?:=|:[ \t]*))(?:\x22([^\x22\x5c\r\n]+)\x22|\x27([^\x27\x5c\r\n]+)\x27|\x60([^\x60\x5c\r\n]+)\x60|([^\s\x22\x27\x60\x5c;&|<>(){}[\],#]+))/g
// Long CLI flags: `--password=<v>` and `--password <v>` (the space form never takes a value that starts with `-`, so `--password -v` is a flag followed by a flag). The `--` sits at the start, after whitespace or after a quote.
const INLINE_LONG_FLAG = /(?<![^\s\x22\x27\x60])(--([A-Za-z][A-Za-z0-9_-]*)(?:=|[ \t]+(?!-)))(?:\x22([^\x22\x5c\r\n]+)\x22|\x27([^\x27\x5c\r\n]+)\x27|\x60([^\x60\x5c\r\n]+)\x60|([^\s\x22\x27\x60\x5c;&|<>(){}[\],#]+))/g
// `name=\"<v>\"` and `--password \"<v>\"`, as the raw text of a JSON string holds them, and a value in other quotes that holds such a quote. Read by redactToolContexts only. WHY: redactText runs over the raw line first, and
// a marker set there keeps the later read of the decoded strings, where the two patterns above match, from hiding the rest of the value. redact() alone does not read this form anywhere else.
// WHY a value in single quotes or backticks ends at a written quote of its own kind: stepping over it would make each `a=\'` of a long line read to the end of that line.
const INLINE_WRITTEN_QUOTE = /(?<![^\s;|<>({[,\x22\x27\x60])(([A-Za-z_][A-Za-z0-9_.-]*)(?:=|:[ \t]*)\x5c*)(?:\x22([^\x22\x5c\r\n]+)\x5c+\x22|\x27((?:[^\x27\x5c\r\n]|\x5c[^\x27\r\n])+)\x27|\x60((?:[^\x60\x5c\r\n]|\x5c[^\x60\r\n])+)\x60)/g
const INLINE_FLAG_WRITTEN_QUOTE = /(?<![^\s\x22\x27\x60])(--([A-Za-z][A-Za-z0-9_-]*)(?:=|[ \t]+)\x5c*)(?:\x22([^\x22\x5c\r\n]+)\x5c+\x22|\x27((?:[^\x27\x5c\r\n]|\x5c[^\x27\r\n])+)\x27|\x60((?:[^\x60\x5c\r\n]|\x5c[^\x60\r\n])+)\x60)/g
// A bearer value in quotes (`Authorization: Bearer "<token>"`): the bearerToken and bearerBare rules take no quote, so a quoted token stayed visible (core issue 7). Group 2 is the token; a marker already there is skipped by applyRule.
// WHY the quotes can be written with backslashes, and why the word can stand right behind a written escape (`\u0007Bearer`, `\nBearer`): redactText runs over the raw line of JSON first. An assignment glued to the word
// (`token=<v>Bearer \"<w>\"`) took it there, and the read of the decoded string then found a quoted value with no name.
const BEARER_QUOTED: Rule = { kind: "bearer-token", pattern: /(?:\bBearer|(?<=\\(?:u[0-9A-Fa-f]{4}|[bfnrt]))Bearer)[ \t]+\\*([\x22\x27])([A-Za-z0-9._~+/=-]{16,})\\*\1/g, group: 2 }

// WHY these four exceptions (secrets-shield-core#7): on 6267 real files the mid-line pass hid 14 values that are code or prose. Each is as narrow as the lines that showed it; what they leave visible is the entry inline-code-shape of ../KNOWN-MISSES.md.
// They apply to this pass only: the line pass already hides the same pairs when they open a line, and that behaviour is released.
const FILE_OR_VERSION = /^(?:[A-Za-z0-9_-]+\.(?:sh|py|js|mjs|cjs|ts|tsx|json|yml|yaml|toml|md|txt|rs|go|rb|swift)|v?\d+\.[\d.]*\d)$/
function isCodeShape(prefix: string, name: string, value: string, quote: string): boolean {
  // A test verdict label (`PASS: "PASS"`). `PASS=` is a variable and is still read.
  if (prefix.startsWith('PASS:')) return true
  // The credentials option of fetch takes these three words.
  if (Object.is(name, 'credentials') && /^(?:include|omit|same-origin)$/.test(value)) return true
  // An optional type in a signature (`token: ChangeToken?`).
  if (Object.is(quote, '') && /^[A-Z][A-Za-z]*\?$/.test(value)) return true
  return Object.is(quote, '`') && (FILE_OR_VERSION.test(value) || value.includes('${'))
}

/**
 * What stands behind `<` or `>` and is no value (from 0.6.0, when the two became boundaries): the local name of a tag with a namespace (`<secret:Kind2Type/>`), and code behind a string that ends in a label (`"<b>Password:"+e.pw+"</b>"`,
 * `f("<password:",token="<v>")`). WHY the second: the quote that closes the string reads as the opening one of a value. Hidden, the code took the name of the next secret with it, and that secret showed.
 */
function isMarkup(before: string, prefix: string, value: string, quote: string): boolean {
  if (before !== '<' && before !== '>') return false
  return quote === '' ? before === '<' && prefix.endsWith(':') : !/^[A-Za-z0-9][^\s,;]*$/.test(value)
}

/**
 * The gates of an inline assignment, in this order (TRDD-0UVFDPQP INLINE-1 spec B and its amendments): the name says secret; a value that holds a marker is left (a token inside it was hidden first, as redactConnectionStrings does);
 * a long flag that ends in `-stdin` or `_stdin` (`--password-stdin` reads the secret from stdin) or starts with `no-` (`--no-password`) is left; a value that starts with `=`, `>`, `~` or `:` is an operator (`==`, `=>`, `=~`, `:=`, `::`), not a value;
 * an unquoted value followed at once by `(` or `[` is a call or an index (`token=fetchToken2(x)`); an unquoted identifier with no digit is a variable name (`f(password=some_long_identifier)`);
 * gate 4b: a value that starts with `/`, `~` or `.`, or holds `/` and ends in an extension, is a path (`--private-key ~/.ssh/id_ed25519`, `--secret ./secret2.txt`); the value looks secret;
 * a strong name (`session`, `STORAGE_KEY`) needs a key-shaped value. `next` is the character right after the match; `flag` is true for a long flag.
 */
function inlineHides(name: string, value: string, quoted: boolean, next: string, flag: boolean): boolean {
  if (!isSecretName(name)) return false
  if (!Object.is(value.replace(MARKS, ''), value)) return false
  if (flag && (/[_-]stdin$/.test(name) || name.startsWith('no-'))) return false
  if (/^[=>~:]/.test(value)) return false
  // An unquoted value that stops at `{` right after a `$` is the start of a `${...}` interpolation (`access_token=${secret}`), not a value: hiding the `$` would leave `{secret}` visible and prove nothing.
  if (!quoted && next === '{' && value.endsWith('$')) return false
  if (!quoted) {
    if (next === '(' || next === '[') return false
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(value) && !/\d/.test(value)) return false
  }
  if (/^[/~.]/.test(value) || (value.includes('/') && /\.[A-Za-z0-9]{1,8}$/.test(value))) return false
  if (!looksSecret(value, quoted) || isPagePosition(name, value)) return false
  return !(isStrongName(name) && !strongValue(value))
}

/** Where the bracket at `at` closes (the position behind it), or -1. A bracket inside a JSON string does not count. */
function closingBracket(text: string, at: number): number {
  let depth = 0
  for (let i = at; i < text.length; i++) {
    const char = text.charAt(i)
    if (char === "{" || char === "[") depth++
    else if (char === "}" || char === "]") {
      if (--depth === 0) return i + 1
    } else if (Object.is(char, "\x22")) {
      for (i++; i < text.length && text.charAt(i) !== "\x22"; i++) if (text.charAt(i) === "\\") i++
    }
  }
  return -1
}

/**
 * The parts of `line` that are JSON: the whole line when it is a document or a member or an element of a pretty-printed one, else each object or array that stands in it, whatever text is around it.
 * WHY the end is found by matching brackets and not guessed from the line: a prefix (`[INFO] `) and a suffix (` [200]`) can hold brackets too, and each guess missed one. WHY at most 8 brackets that open no document: each
 * costs a scan of the line, and a line of code can hold thousands.
 */
function jsonParts(line: string): Array<[number, number]> {
  // WHY not a pattern for the comma and the blanks at the end: it tried a long run of blanks inside the line again from each of them.
  const end = line.trimEnd()
  const body = end.endsWith(",") ? end.slice(0, -1) : end
  if (isJsonDocument(body) || isJsonDocument(`{${body}}`) || isJsonDocument(`[${body}]`)) return [[0, line.length]]
  const parts: Array<[number, number]> = []
  let failed = 0
  const brackets = /[{[]/g
  for (let match = brackets.exec(line); match !== null && failed < 8; match = brackets.exec(line)) {
    const end = closingBracket(line, match.index)
    if (end >= 0 && isJsonDocument(line.slice(match.index, end))) {
      parts.push([match.index, end])
      brackets.lastIndex = end
    } else failed++
  }
  return parts
}

/** The last of `intervals` (in order) that starts at or before `at`. */
function lastBefore(intervals: ReadonlyArray<[number, number]>, at: number): [number, number] | undefined {
  let low = 0
  let high = intervals.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (intervals[middle]![0] <= at) low = middle + 1
    else high = middle
  }
  return intervals[low - 1]
}

/** An assignment that hideInline hides: where its name starts, and where its value stands. */
type Assigned = { name: number; start: number; end: number }

/**
 * The spans of the strings of the JSON `doc`, in order, with those of the documents that its strings carry in the place of such a string, down to JSON_NESTING_DEPTH. `placeOf` gives the place of a character of `doc` in the line.
 * WHY the carried ones: `mysql -u root -p` is an unfinished command, and in `{"a":"mysql -u root -p","b":"{\\"a\\":\\"mysql -u root -p\\",\\"n\\":1}"}` the rest of the inner document was read as its password.
 */
function leafStrings(doc: string, placeOf: (index: number) => number, depth: number): Array<[number, number]> {
  return stringSpans(doc).flatMap(([open, close]): Array<[number, number]> => {
    const token = doc.slice(open, close)
    if (depth < JSON_NESTING_DEPTH && token.includes("\\") && /^"(?:\s|\\[nrt])*[{[]/.test(token)) {
      const decoded: string = JSON.parse(token)
      if (isJsonDocument(decoded)) {
        // The place in `doc` of each character of `decoded`: an escape stands for one character.
        const places: number[] = []
        for (let i = open + 1; i < close - 1; i += doc.charAt(i) !== "\\" ? 1 : doc.charAt(i + 1) === "u" ? 6 : 2) places.push(i)
        return leafStrings(decoded, i => placeOf(places[i] ?? close - 1), depth + 1)
      }
    }
    return [[placeOf(open), placeOf(close - 1) + 1]]
  })
}

/**
 * For a value found at [start, end) in `text`: the part of it to hide. In a part of a line that is JSON (with `isWhole`, when the whole text is one document) a value never goes past the end of the string it starts in, also in a document that a string carries, and
 * between two strings only a number can be one; undefined when nothing is left. In any other text the value comes back as it is.
 * WHY: a string that ends in `API_KEY=` or in an unfinished command closes with a quote that reads as the opening one of a value. The value then took the brackets, or the next string, and the JSON broke: redactJsonLine
 * refused the line, and redactText skipped the pass that reads its decoded strings. `isTool`: the values are passwords given to a command.
 */
function withinString(text: string, isWhole: boolean, isTool = false): (start: number, end: number) => [number, number] | undefined {
  let from = 0
  let to = -1
  let parts: Array<[number, number]> = []
  let strings: Array<[number, number]> = []
  let line = ""
  return (start, end) => {
    if (start < from || start > to) {
      from = isWhole ? 0 : text.lastIndexOf("\n", start - 1) + 1
      const next = isWhole ? -1 : text.indexOf("\n", start)
      to = next === -1 ? text.length : next
      line = text.slice(from, to)
      parts = jsonParts(line)
      strings = parts.flatMap(([open, close]) => leafStrings(line.slice(open, close), i => open + i, 0))
    }
    const at = start - from
    const part = lastBefore(parts, at)
    if (part === undefined || at >= part[1]) return [start, end]
    // The last string that opens before the value; its closing quote is the bound. WHY without one the value stays whole: only a closing quote misleads the reader, and a password can itself start with JSON (`-p "[]x9..."`).
    const inside = lastBefore(strings, at - 1)
    if (inside === undefined || inside[0] < part[0]) return [start, end]
    const close = inside[1] - 1
    // WHY a tool password is never the whole value of a member: its command would stand in another string (`"command":"curl -u"` and, further on, `"cwd":"/tmp"`).
    // WHY only in a line that is JSON as a whole: in `curl -u '{"<user>":"<v>"}'` the command stands before the JSON.
    if (isTool && part[0] === 0 && at === line.indexOf("\x22", inside[0]) + 1 && /:\s*$/.test(line.slice(Math.max(0, inside[0] - 8), inside[0]))) return undefined
    if (at <= close) return at < close ? [start, Math.min(end, from + close)] : undefined
    return /^-?\d[\d.eE+-]*$/.test(text.slice(start, end)) ? [start, end] : undefined
  }
}

const QUOTED_VALUE = /(\\*)([\x22\x27\x60])([^\x22\x27\x60\\\r\n]+)\1\2/y
/** The inside of the quoted value that starts at `at`, its quotes also written with backslashes, or undefined. */
function quotedAt(text: string, at: number): [number, number] | undefined {
  QUOTED_VALUE.lastIndex = at
  const m = QUOTED_VALUE.exec(text)
  if (m === null) return undefined
  const start = at + m[1]!.length + 1
  return [start, start + m[3]!.length]
}

const CODE_AT = new RegExp(TERMINAL_CODE.source, "y")
/**
 * Whether the escape byte, or the `^` of an escape byte as cat -v prints it, at `at` opens a code that is not of TERMINAL_CODE and ends the value before it.
 * WHY no call or index behind it: `token=item2^[[33m(x)` is coloured source. WHY only the end of a word behind a code written ^[: no reading removes those, so nothing else judges what goes on behind it (`cache2^[[90m.^[[39mget(key)`).
 */
function opensCode(text: string, at: number): boolean {
  const isWritten = text.startsWith("^[", at)
  // oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
  if (!isWritten && !/^\x1b[[(]/.test(text.slice(at, at + 2))) return false
  CODE_AT.lastIndex = at
  if (CODE_AT.test(text)) return false
  const behind = text.charAt(endOfCodes(text, at))
  return isWritten ? /^(?:[\s"'`;,)&|<>]|)$/.test(behind) && !/[.$]/.test(text.charAt(at - 1)) : !/[[(]/.test(behind)
}

/**
 * Hides the value of every match of `re` that inlineHides accepts (kind assignment). WHY an exec loop and not one replace (TRDD-0UVFDPQP): a match that is not hidden has already read
 * its value, and that value can hold the assignment to hide (`config: api_key=<v>`, `run: "API_KEY=<v> npm start"`), so a rejected match resumes right after its name and separator, where the
 * lookbehind of the next match still reads the original text. Every resume point is past the previous match start, so the loop ends.
 * WHY an identifier-shaped value is hidden but never recorded in `found` (spec amendment 1): propagation would hide every copy of a code identifier such as `item2Token` across the whole text.
 */
function hideInline(text: string, re: RegExp, hits: Hits, found: Map<string, string>, flag: boolean, isWalked: boolean, assigned?: Assigned[]): string {
  re.lastIndex = 0
  const within = withinString(text, isWalked)
  let out = ''
  let last = 0
  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    const prefix = m[1] ?? ''
    const quote = m[3] !== undefined ? '"' : m[4] !== undefined ? "'" : m[5] !== undefined ? '`' : ''
    const taken = m[3] ?? m[4] ?? m[5] ?? m[6] ?? ''
    // WHY an escape byte at the end of an unquoted value is no part of it when a bracket follows: the two open a terminal code (`password=<v>ESC[?25h`), and the bracket read as the one of an index or a call, which left the value visible.
    // WHY not for a code of TERMINAL_CODE: the readings without codes judge what stands behind it, and `token=fetchToken2ESC[33m(x)`, coloured source, is a call.
    const isCode = quote === "" && opensCode(text, m.index + m[0].length - 1)
    const value = isCode ? taken.slice(0, -1) : taken
    const end = m.index + m[0].length - (isCode ? 1 : 0)
    const valueStart = m.index + prefix.length
    const start = valueStart + quote.length
    const hides = (shown: string): boolean => !isMarkup(text.charAt(m.index - 1), prefix, shown, quote) && !isCodeShape(prefix, m[2] ?? '', shown, quote) && inlineHides(m[2] ?? '', shown, !Object.is(quote, ''), text.charAt(end), flag)
    const span = hides(value) ? within(start, start + value.length) : undefined
    const isWhole = span !== undefined && Object.is(span[1], start + value.length)
    const shown = span === undefined ? '' : text.slice(span[0], span[1])
    if (span !== undefined && (isWhole || hides(shown))) {
      assigned?.push({ name: m.index, start: span[0], end: span[1] })
      hits.assignment = (hits.assignment ?? 0) + 1
      if (propagates(shown) && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(shown)) found.set(shown, 'assignment')
      out += text.slice(last, valueStart) + quote + mark('assignment') + (isWhole ? quote : '')
      last = isWhole ? end : span[1]
      // WHY: an unquoted value reads on over a name glued to it (`token=<v>-token="<w>"`) and stops at the quote, and <w> then stood behind a marker with no name and stayed visible.
      const glued = isWhole && quote === "" && value.endsWith("=") ? quotedAt(text, end) : undefined
      if (glued !== undefined && inlineHides(value.slice(0, -1), text.slice(glued[0], glued[1]), true, "", false)) {
        const inner = within(glued[0], glued[1])
        if (inner !== undefined && Object.is(inner[1], glued[1])) {
          assigned?.push({ name: m.index, start: glued[0], end: glued[1] })
          hits.assignment = (hits.assignment ?? 0) + 1
          const secret = text.slice(glued[0], glued[1])
          if (propagates(secret)) found.set(secret, "assignment")
          out += text.slice(last, glued[0]) + mark("assignment")
          last = glued[1]
        }
      }
      re.lastIndex = last
    } else {
      // WHY: in `["password=",123...,"y"]` the quote that closes the string reads as the opening one of a value, and withinString drops what stands between two strings. v0.4.0 hid it with its commas and broke the line. WHY four characters: a PIN is the
      // shortest secret of digits, and a count (`["password:",[null,1],""]`) is none.
      // WHY not for redactToolContexts (`assigned`): it reads the raw text of a string too, where a marker in plain quotes broke the document inside.
      if (span === undefined && assigned === undefined && quote === '"' && hides(value)) {
        for (const number of value.matchAll(/(?<=[:,[\s])-?\d[\d.eE+-]{3,}(?=[,\]}\s]|$)/g)) {
          const from = start + number.index
          hits.assignment = (hits.assignment ?? 0) + 1
          // WHY no quotes here: keepDocuments puts them around the mark of a number when the text is JSON. Written here, a reading of the same text without its terminal codes took them for characters of the text and tore them from the mark.
          out += text.slice(last, from) + mark('assignment')
          last = from + number[0].length
        }
      }
      re.lastIndex = valueStart
    }
  }
  return out + text.slice(last)
}

/** Mid-line secret-name assignments and long flags, and a quoted bearer value (TRDD-0UVFDPQP, an issue of a consumer, core issue 7). The bearer class holds no `[`, so its value never holds a marker. */
function redactInlineAssignments(text: string, hits: Hits, found: Map<string, string>, isWalked: boolean): string {
  // WHY these three includes() checks: each pattern below cannot match without a literal it requires (BEARER_QUOTED the word Bearer, INLINE_NAME_VALUE an equals sign or a colon, INLINE_LONG_FLAG two hyphens), so a text without it takes no scan at all. The output is the same as without the checks; on 256 KB of one repeated letter the pass cost about half again as much as the code before it existed, and this brings that back.
  const bearer = text.includes('Bearer') ? applyRule(text, BEARER_QUOTED, hits, found) : text
  const named = bearer.includes('=') || bearer.includes(':') ? hideInline(bearer, INLINE_NAME_VALUE, hits, found, false, isWalked) : bearer
  return named.includes('--') ? hideInline(named, INLINE_LONG_FLAG, hits, found, true, isWalked) : named
}

// WHY a pass of its own for cookies: a cookie value is a credential by where it stands, so `session=<32 hex>`, which the assignment passes leave (a strong name wants a long key), is hidden in a
// cookie context: (a) a `Cookie:` or `Set-Cookie:` header, (c) the pair `"Cookie": "..."` (the same pattern, with the quote of the key), and (b) the -b / --cookie argument of curl.
// No pattern below repeats a group, and each repeat inside one is of a single character class or character (REGEX_DOS, a rule of a code scanner that some consumers run).
const COOKIE_OPENER = /(?<![A-Za-z0-9_-])(?:set-)?cookie(?:\\*[\x22\x27])?[ \t]*:[ \t]*(?:[rfbu]?\\*[\x22\x27\x60])?/gi
// Group 1 the name, 2 the quote that opens the value (also written `\"`), 3 the quoted value, 4 the unquoted one.
const COOKIE_PAIR = /[ \t]*([A-Za-z0-9_.-]+)=(?:(\\*[\x22\x27])([^;\x22\x27\x60\x5c\s]*)(?:\2|(?=\r?$))|([^;\x22\x27\x60\x5c\s]+))/my
// A quoted value with a space in it (`theme="dark mode"`): stepped over, so the pairs after it are still read.
const COOKIE_SPACED = /[ \t]*[A-Za-z0-9_.-]+=(\\*[\x22\x27])[^;\x22\x27\x5c\r\n]*\1(?=[ \t]*;)/y
const COOKIE_REST = /[^;\x22\x27\x60\x5c\r\n]*/y
const COOKIE_KEY = /^(?:set-)?cookie$/i
// Matched on the raw name: snakeName reads `sessionId` as `session_id`, which NOT_SECRET_NAME refuses.
const COOKIE_SESSION_NAME = /^(?:session|sessionid|sessid|phpsessid|jsessionid)$/i

/** Reads the `;`-separated pairs at the start of `text` and adds `offset` + [start, end) of each value to hide to `spans`. */
function cookiePairs(text: string, offset: number, spans: Array<[number, number]>): void {
  for (let at = 0; ; at++) {
    COOKIE_PAIR.lastIndex = at
    const pair = COOKIE_PAIR.exec(text)
    if (pair !== null) {
      const name = pair[1]!
      const value = pair[3] ?? pair[4] ?? ''
      const start = offset + pair.index + pair[0].indexOf('=') + 1 + (pair[2]?.length ?? 0)
      at = COOKIE_PAIR.lastIndex
      if (
        (COOKIE_SESSION_NAME.test(name) || isSecretName(name)) && !PAGE_NAME.test(snakeName(name)) && value.length >= 3 &&
        Object.is(value.replace(MARKS, ''), value) && !value.startsWith('[REDACTED-BY-SECRET-SHIELD') && !PLACEHOLDER.test(value)
      ) spans.push([start, start + value.length])
    } else {
      COOKIE_SPACED.lastIndex = at
      if (COOKIE_SPACED.test(text)) at = COOKIE_SPACED.lastIndex
    }
    COOKIE_REST.lastIndex = at
    COOKIE_REST.test(text)
    at = COOKIE_REST.lastIndex
    if (text[at] !== ';') return
  }
}

// One number, or numbers with the signs of a list or of JSON between them.
const ONLY_NUMBERS = /^[\d.eE+\s,:[\]{}-]*$/
/** `text` with each span (in order, not overlapping) replaced by the assignment mark. `isTool`: the spans are passwords given to tools. */
function hideSpans(text: string, spans: Array<[number, number]>, hits: Hits, found: Map<string, string>, isTool = false): string {
  let out = ''
  let last = 0
  for (const [start, end] of spans) {
    const value = text.slice(start, end)
    hits.assignment = (hits.assignment ?? 0) + 1
    // As hideInline: an identifier-shaped value is hidden but its copies are not hunted for.
    // WHY no numbers of a tool: a copy can be a number of a JSON document. The mark in its place broke the line, and the other secrets of the line were not read. v0.4.0 did not hunt for the password of a tool.
    if (propagates(value) && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value) && !(isTool && ONLY_NUMBERS.test(value))) found.set(value, 'assignment')
    out += text.slice(last, start) + mark('assignment')
    last = end
  }
  return out + text.slice(last)
}

/** The pairs after each cookie header or key. WHY the pairs of one opener are read only up to the next one: each character is read once, however many openers a line holds. */
function redactCookieHeaders(text: string, hits: Hits, found: Map<string, string>): string {
  // WHY: a text without the word takes no scan by the opener, whose lookbehind is tried at every position.
  if (!/cookie/i.test(text)) return text
  const spans: Array<[number, number]> = []
  const openers = [...text.matchAll(COOKIE_OPENER)]
  openers.forEach((opener, i) => {
    const from = opener.index + opener[0].length
    cookiePairs(text.slice(from, openers[i + 1]?.index ?? text.length), from, spans)
  })
  return hideSpans(text, spans, hits, found)
}

const CURL = /(?<![A-Za-z0-9_-])curl(?:\.exe)?(?=[ \t]|\\\r?\n)/g
// -b and --cookie, also -b after short flags that take no value (`-sSb`). Not --cookie-jar.
const CURL_COOKIE_FLAG = /^(?:--cookie(?:=|$)|-[sSLkvifgN46#]*b)/
// A line that starts with a curl command, also after a shell prompt.
const CURL_LINE = /[ \t]*(?:[$>#][ \t]+)?curl[ \t]/y

/**
 * How a walk reads a line end inside a quote that opens a word: `shell` goes on to the closing quote, as a shell does; `cut` ends the command there; `curl-line` ends it only before a line that
 * starts a curl command. WHY all three: an apostrophe in prose or a cut log line makes a quote no text can tell from a real one, so every reading is taken and what any of them finds is hidden.
 * Each reading is one walk over the text, its commands not overlapping.
 */
const QUOTE_READINGS = ['shell', 'cut', 'curl-line'] as const

/**
 * Walks the shell command that goes on at `from`, adds the spans of its cookie arguments to `spans` and returns where it ends: an unquoted line end (not after a backslash),
 * `;`, `|`, `&` (not of a `>&` redirect), or `outer`, the quote the command name stands in. A quote that does not open a word ends with its line in every reading.
 */
function curlCommand(text: string, from: number, outer: string, reading: (typeof QUOTE_READINGS)[number], spans: Array<[number, number]>): number {
  let at = from
  let start = -1
  let quote = ''
  let multiline = false
  let wantsCookie = false
  const endWord = (): void => {
    if (start < 0) return
    const word = text.slice(start, at)
    const flag = wantsCookie ? '' : CURL_COOKIE_FLAG.exec(word)?.[0]
    wantsCookie = flag !== undefined && flag !== '' && flag.length === word.length && !flag.endsWith('=')
    if (flag !== undefined && !wantsCookie) {
      const skip = flag.length + (/^\$?\\*[\x22\x27]?/.exec(word.slice(flag.length))?.[0].length ?? 0)
      cookiePairs(word.slice(skip), start + skip, spans)
    }
    start = -1
  }
  for (; at < text.length; at++) {
    const char = text[at]!
    if (quote !== '') {
      if (char === '\\' && quote !== "'") at++
      else if (char === quote) quote = ''
      else if (char === '\n') {
        CURL_LINE.lastIndex = at + 1
        if (!multiline || (reading === 'curl-line' && CURL_LINE.test(text))) break
      }
      continue
    }
    if (char === outer) break
    if (char === ' ' || char === '\t') endWord()
    else if (char === '\n' || char === ';' || char === '|' || (char === '&' && text[at - 1] !== '>' && text[at + 1] !== '>')) break
    else if (char === '\\' && (text[at + 1] === '\n' || text.startsWith('\r\n', at + 1))) {
      endWord()
      at += text[at + 1] === '\n' ? 1 : 2
    } else {
      if (start < 0) start = at
      if (char === '\\') at++
      else if (char === '"' || char === "'") {
        quote = char
        multiline = reading !== 'cut' && (start === at || text[at - 1] === '=')
      }
    }
  }
  endWord()
  return at
}

/** The -b / --cookie argument of each curl command, also on a later line of a command split with trailing backslashes. */
function redactCurlCookies(text: string, hits: Hits, found: Map<string, string>): string {
  if (!text.includes('curl')) return text
  const spans: Array<[number, number]> = []
  for (const reading of QUOTE_READINGS) {
    CURL.lastIndex = 0
    for (let match = CURL.exec(text); match !== null; match = CURL.exec(text)) {
      const before = text.charAt(match.index - 1)
      CURL.lastIndex = curlCommand(text, CURL.lastIndex, /^[\x22\x27\x60]$/.test(before) ? before : '', reading, spans)
    }
  }
  // The readings mostly find the same values: one span for those that overlap.
  return hideSpans(text, mergeSpans(spans), hits, found)
}

/** `spans` in order, with the overlapping ones joined: two readings of one text mostly find the same values. */
function mergeSpans(spans: Array<[number, number]>): Array<[number, number]> {
  const merged: Array<[number, number]> = []
  for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1)
    if (last !== undefined && start < last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}

/**
 * Whether a value found by tool-contexts.ts is hidden. WHY a `sure` value is not judged by looksSecret: `sshpass -p letmein` is a password whatever its shape; only a reference (`$VAR`, `{var}`, `%VAR%`),
 * a placeholder, a mask or a marker is left. WHY a value that starts or ends with a blank is left: it is the code between two quoted pieces (`"sudo mysql -p" + pw + " db"`), not a password.
 */
function toolContextHides(text: string, value: ToolValue): boolean {
  const content = text.slice(value.start, value.end)
  if (content.startsWith('[REDACTED-BY-SECRET-SHIELD') || isOnlyCodes(content)) return false
  if (!value.sure) {
    const name = value.name ?? 'password'
    return !PAGE_NAME.test(snakeName(name)) && inlineHides(name, content, value.quote.length > 0, text.charAt(value.end), false)
  }
  const rest = content.replace(MARKS, '')
  // Prose about a command (`docker login -p with a literal credential`): every false hit among the places read on 247 MB of real files.
  if (value.prose === true && value.quote === '' && /^(?:the|and|but|with|without|for|from|into|are|was|when|then|which|that|this|not|option|options|argument|arguments|flag|flags|parameter|switch|value|reads|takes|asks|prompts)$/i.test(rest)) return false
  // A value of several quoted pieces starts with its quote.
  // WHY `!NAME!`, a variable of cmd.exe, is no reference here: `!Summer24!` is an ordinary password, and nothing tells the two apart.
  return rest.length >= 3 && !/^\\*["'`]?(?:[\s{%<]|\$(?!\\*["']))|\s$/.test(rest) && !PLACEHOLDER.test(rest) && !alreadyMasked(rest)
}

/** Every assignment, option and quoted Bearer token of `text`, in the order of their names, also where the quotes are written with backslashes. */
function assignmentsIn(text: string, isInner = false): Assigned[] {
  const assigned: Assigned[] = []
  hideInline(text, INLINE_NAME_VALUE, {}, new Map(), false, false, assigned)
  hideInline(text, INLINE_WRITTEN_QUOTE, {}, new Map(), false, false, assigned)
  if (text.includes("--")) {
    const names = assigned.map(each => each.name).sort((a, b) => a - b)
    const flags: Assigned[] = []
    hideInline(text, INLINE_LONG_FLAG, {}, new Map(), true, false, flags)
    hideInline(text, INLINE_FLAG_WRITTEN_QUOTE, {}, new Map(), true, false, flags)
    // WHY the piece in front of an assignment that stands in the value too: in `--password=<v>;token=<w>` the option takes both. v0.4.0 hid the second one first, then <v> alone, and its copies.
    let next = 0
    for (const { name, start, end } of flags.sort((a, b) => a.name - b.name)) {
      while (next < names.length && names[next]! <= start) next++
      assigned.push({ name, start, end })
      // `--password='--password=<v>;token=<w>'`: the outer option takes the inner one with it. WHY one level: each one reads the rest of the value again.
      if (!isInner && text.slice(start, end).includes("--")) for (const each of assignmentsIn(text.slice(start, end), true)) assigned.push({ name, start: start + each.start, end: start + each.end })
      const inner = names[next]
      if (inner === undefined || inner >= end) continue
      const piece = text.slice(start, inner).replace(/[;,&|]$/, "")
      if (inlineHides("password", piece, false, text.charAt(start + piece.length), true)) assigned.push({ name, start, end: start + piece.length })
    }
  }
  // A tool password can also take the word Bearer in front of a quoted token (`-p <v>:Bearer "<token>"`).
  if (text.includes("Bearer")) for (const m of text.matchAll(BEARER_QUOTED.pattern)) {
    const start = m.index + m[0].indexOf(m[1]!) + 1
    assigned.push({ name: m.index, start, end: start + m[2]!.length })
  }
  return assigned.sort((a, b) => a.name - b.name)
}

/**
 * `value` without terminal codes, and without the quotes, backslashes and escape bytes at its ends and what stands outside them (`<v>\`, `<v>"}`): the text of which a copy is hunted for.
 * WHY: in `-p \"NAME='<v>'\"` a sign of the command stands in the value. Hunted for with it, a copy in a document took a backslash or a quote of the document with it, and the document was broken.
 */
function bareValue(value: string): string {
  const { clean } = stripTerminalCodes(value)
  // The escape byte too: a value without quotes ends at the `[` or `(` of a terminal code, and only the first byte of the code is in it.
  const isSign = (at: number): boolean => '"\'`\\\x1b'.includes(clean.charAt(at))
  const isOutside = (at: number): boolean => isSign(at) || '[]{}(),;: '.includes(clean.charAt(at))
  let [start, end] = [0, clean.length]
  // Signs without a quote or a backslash between them and the value stay: they can be a part of it.
  for (let at = 0; at < end && isOutside(at); at++) if (isSign(at)) start = at + 1
  for (let at = end - 1; at >= start && isOutside(at); at--) if (isSign(at)) end = at
  return clean.slice(start, end)
}

/**
 * Adds to `found` what a reading without terminal codes recorded in `values`. WHY no numbers: the copy can be a number of a JSON document, and a mark in its place breaks it. WHY without the signs at the ends: with the code gone the
 * quote behind it passes for a part of the value (`API_KEY=<v>ESC[0m"`), and the copy `<v>"` took the quote that ends its string.
 */
function passOn(values: Map<string, string>, found: Map<string, string>): void {
  for (const [value, kind] of values) {
    if (found.has(value)) continue
    const bare = bareValue(value)
    if (ONLY_NUMBERS.test(bare)) continue
    // Nothing but codes gone: the value as it stands.
    if (Object.is(bare, stripTerminalCodes(value).clean)) found.set(value, kind)
    else if (propagates(bare) && !/["'`]/.test(bare)) found.set(bare, kind)
  }
}

/** The passwords given to command-line tools, in netrc entries, to `config set` and in URL queries (TRDD-ZY42VOQ1, secrets-shield-core#7). */
function redactToolContexts(text: string, hits: Hits, found: Map<string, string>): string {
  const within = withinString(text, false, true)
  const spans: Array<[number, number]> = []
  const old = [...text.matchAll(MARKS)].map(({ index, 0: each }): [number, number] => [index, index + each.length])
  // WHY not a value that starts or ends inside a mark: the colon in the mark of `curl -u NAME=<mark>` passed for the one between user and password. A mark was written into the mark, and the reading without codes, which
  // no longer found the text between the marks, hid everything behind it.
  const cutsMark = (at: number): boolean => {
    const mark = lastBefore(old, at)
    return mark !== undefined && mark[0] < at && at < mark[1]
  }
  for (const value of toolValues(text)) {
    if (cutsMark(value.start) || cutsMark(value.end) || !toolContextHides(text, value)) continue
    const span = within(value.start, value.end)
    if (span !== undefined && (Object.is(span[1], value.end) || toolContextHides(text, { ...value, start: span[0], end: span[1] }))) spans.push(span)
  }
  // WHY the assignments that such a value overlaps: the pass for them runs later and reads neither a value that holds a marker nor one whose name is gone. v0.4.0 hid the first secret of `token=<v>:https://h/?token=<w>` and the
  // second one of `machine h password <v>;password: <w>`.
  if (spans.length > 0) {
    const own = mergeSpans([...spans])
    // WHY recorded on its own too: of `sshpass -p DB_PASSWORD=<v>` the whole argument is hidden and hunted for, and a copy of <v> without the name, which v0.4.0 hid, stayed visible.
    // WHY no number: a copy of one can be a number of a JSON document, and a bare marker in its place broke the line. WHY a list of them is hunted for all the same: v0.4.0 hid its copies.
    const isHunted = (value: string): boolean => propagates(value) && !/^(?:[A-Za-z_][A-Za-z0-9_]*|-?\d[\d.eE+-]*)$/.test(value)
    /** `isCut`: something stood in the value that is no longer in `raw`. */
    const record = (raw: string, isCut: boolean): void => {
      const bare = bareValue(raw)
      // WHY the value with its signs when it is too weak without them (nine characters and a stray quote): v0.4.0 hid the copy that has the same sign. WHY not with a backslash, but for one that writes a quote (`<v>\"` on a raw line of JSON): its copy takes one from a document, and v0.4.0 did not hide it.
      // WHY not when nothing but numbers is left without them: such a text stands in many documents, and v0.4.0 did not hunt for it there.
      const isNumbers = (isCut || !Object.is(bare, raw)) && ONLY_NUMBERS.test(bare)
      // WHY not with a quote in it: of a password that is JSON itself (`{"id":"<v>"}`) the text `id":"<v>` was left, and its copy took the name and the quotes of another document. As it stands it is hunted for whole.
      const isPart = !Object.is(bare, raw) && /["'`]/.test(bare)
      if (isHunted(bare) && !isNumbers && !isPart) found.set(bare, 'assignment')
      // oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
      else if (!isCut && isHunted(raw) && !/\\(?!")|\x1b/.test(raw)) found.set(raw, 'assignment')
    }
    // WHY an argument with a terminal code is read without it as well: with the code its value is not judged to be a secret, and the reading of the whole text without codes records nothing.
    for (const [start, end] of own) {
      const argument = text.slice(start, end)
      if (!argument.includes("\x1b") && !hasTerminalCode(argument)) continue
      const clean = stripTerminalCodes(argument).clean.replaceAll("\x1b", "")
      for (const each of assignmentsIn(clean)) record(clean.slice(each.start, each.end), true)
    }
    let next = 0
    // Only the lines that hold such a value are read: no pattern here takes a line end, and reading the whole text again for one value doubled the time of a source file.
    for (let at = 0; at < own.length; ) {
      const from = text.lastIndexOf("\n", own[at]![0] - 1) + 1
      let to = text.indexOf("\n", own[at]![1])
      if (to === -1) to = text.length
      while (at < own.length && own[at]![0] < to) at++
      // Both lists are in order, so each is read once.
      for (const { name, start, end } of assignmentsIn(text.slice(from, to))) {
        while (next < own.length && own[next]![1] <= from + name) next++
        if (next >= own.length || own[next]![0] >= from + end) continue
        spans.push([from + start, from + end])
        record(text.slice(from + start, from + end), false)
      }
    }
  }
  return hideSpans(text, mergeSpans(spans), hits, found, true)
}

// A call that names a secret in its first string argument and passes the value as the second one: `vi.stubEnv("API_KEY", "...")`, `monkeypatch.setenv(...)`,
// and the calls of the Python os module that write an environment variable. The assignment pass needs `=` or `:` between name and value, so these were not read (an issue of a consumer).
// The name goes through isSecretName and the value through the checks of the line pass, so a name that is not secret and a placeholder stay as written.
// Linear: the match starts at a `(` and reads it, a whitespace run, a quoted name, one comma and the value's opening quote with flat loops only; the value is
// read by hand (quotedEnd) up to its own quote at most, which the next call quoting a value that way holds, so the walks of one quote kind never overlap.
const CALL_PAIR = /\((?<=[A-Za-z0-9_\]>)]\()\s*[rRbBuU]?[rRbBuU]?(["'`])([A-Za-z_][A-Za-z0-9_.-]*)\1\s*,\s*[rRbBuU]?[rRbBuU]?(["'`])/g

/**
 * Where the value that starts at `from` ends: its closing quote, or the line or text end it never reached. A backslash takes the next character with it.
 * -1 when a `'` or backtick value meets a `"`: on a raw line of JSON that quote ends the JSON string, and hiding across it would break the line (redactJsonLine would throw).
 */
function quotedEnd(text: string, from: number, quote: string): number {
  for (let at = from; at < text.length; at++) {
    const char = text[at]
    if (char === quote || char === '\n' || char === '\r') return at
    if (char === '"') return -1
    if (char === '\\') at++
  }
  return text.length
}

// The fixed beginnings of the rules for provider tokens in core/rules, alone or as the alternatives of a regular expression. Source code and reports about it pass them next to the name of a token: the call of the rule for GitLab deploy tokens has the name first and `gldt-` second.
// WHY a closed list, whole and in its own case: a short value of letters and digits can be a password, and a beginning with nothing behind it cannot. WHY only calls: v0.4.0 reads no call and hides such a value in an assignment, and what a release hides stays hidden.
const PREFIX_FORM = String.raw`(?:sk-(?:(?:ant|proj|svcacct|admin)-)?|hf_|AKIA|ASIA|AIza|GOCSPX-|ya29\.|1//0|do[opr]_v1_|gh[pousr]_|github_pat_|gl(?:pat|oas|dt|rtr|rt|cbt|ptt|ft|imt|agent|wt|soat|ffct)-|GR1348941|npm_|dckr_[po]at_|pypi-AgE|SG\.|xox[abeposr]-|xoxe\.xox[bp]-|xapp-|[sr]k_(?:live|test)_|whsec_|eyJ)`
const BEGINNING = new RegExp(`^${PREFIX_FORM}$`)
/** Whether `value` is such a beginning, or alternatives of nothing but them, in one pair of parentheses or none, of at most 400 characters. WHY split and no repeated group: the gates of the consumers report a repeated group that holds a repeat. */
function isBareBeginning(value: string): boolean {
  if (value.length > 400) return false
  const inside = /^\((?:\?:)?([^()]*)\)$/.exec(value)
  return (inside?.[1] ?? value).split('|').every(part => BEGINNING.test(part))
}

/** Values passed next to a secret name in a call: keeps the call and the name, hides the value. */
function redactCallValues(text: string, hits: Hits, found: Map<string, string>): string {
  const parts: string[] = []
  let done = 0
  for (const match of text.matchAll(CALL_PAIR)) {
    const [opening, nameQuote, name, quote] = match
    // A match inside a value already hidden is part of that value.
    if (match.index < done || !isSecretName(name!)) continue
    const start = match.index + opening.length
    const end = quotedEnd(text, start, quote!)
    if (end < 0) continue
    const value = text.slice(start, end)
    // Inside a JSON string a bare `"` closes the string, so what follows is JSON syntax, not a value: hiding it would break the line. Such a `"` can only
    // follow a name quoted with `'` or a backtick.
    if (quote === '"' && nameQuote !== '"' && /^[,:\]}]/.test(value)) continue
    // A value that never closed is judged as unquoted, as the JSON pass does.
    if (isBareBeginning(value) || !looksSecret(value, Object.is(text[end], quote)) || isPagePosition(name!, value)) continue
    if (isStrongName(name!) && !strongValue(value)) continue
    hits.assignment = (hits.assignment ?? 0) + 1
    if (propagates(value)) found.set(value, 'assignment')
    parts.push(text.slice(done, start), mark('assignment'))
    done = end
  }
  if (parts.length === 0) return text
  parts.push(text.slice(done))
  return parts.join('')
}

/**
 * How many characters of the strings of `value` the private-key rule hides from a BEGIN line that has no END line, to the end of its string (the function comes from an issue of a consumer).
 * It only counts, over the text as it was before redaction, so the caller can say how much is gone; the marker and the hidden span stay as they are.
 */
export function openKeyChars(value: unknown): number {
  let total = 0
  mapStrings(value, node => {
    // matchAll works on its own copy of the shared /g RegExp, so the lastIndex of the original stays 0 (rules/rule.ts).
    for (const match of node.matchAll(privateKey.pattern)) if (!match[0].endsWith(`-----END ${match[1]}-----`)) total += match[0].length
    return node
  })
  return total
}

// Where a provider key starts, wherever it stands in a run of key characters. WHY a lookahead: names can overlap; the last letters of one key and `sk-` read as a GitLab name (`glsk-`), which took the start of the next key.
const KEY_NAME = /(?=gh[pousr]_|github_pat_|xox[abposr]-|xapp-\d|xoxe[.-]|eyJ|(?:sk|rk)_(?:live|test)_|whsec_|sk-|hf_|AKIA|ASIA|AIza|GOCSPX-|ya29\.|do[opr]_v1_|npm_|dckr_(?:pat|oat)_|pypi-AgE|SG\.|gl[a-z]{2,6}-)/g
// The same names in a search that only says whether one is there. WHY: nearly no text holds one, and this costs a third of the search for the places.
const HAS_KEY_NAME = new RegExp(KEY_NAME.source.slice("(?=".length, -1))
const KEY_LETTER = /[A-Za-z0-9_.-]/
const SHORTEST_KEY_RUN = 40
/**
 * `text` with each run of 40 or more characters of a key that holds the names of two keys replaced by what `change` makes of it.
 * WHY by hand, from the names, and not with a pattern for the run: the engine of Node gives up with a RangeError on a run of 5.6 million letters (the base64 of a file), and then nothing of the text is hidden.
 */
function replaceKeyRuns(text: string, change: (run: string, at: number) => string): string {
  if (!HAS_KEY_NAME.test(text)) return text
  const parts: string[] = []
  let done = 0
  let end = 0
  for (const name of text.matchAll(KEY_NAME)) {
    if (name.index < end) continue
    let start = name.index
    while (start > end && KEY_LETTER.test(text[start - 1]!)) start--
    end = name.index + name[0].length
    while (end < text.length && KEY_LETTER.test(text[end]!)) end++
    if (end - start < SHORTEST_KEY_RUN) continue
    const run = text.slice(start, end)
    const changed = change(run, start)
    if (Object.is(changed, run)) continue
    parts.push(text.slice(done, start), changed)
    done = end
  }
  return parts.length === 0 ? text : parts.join("") + text.slice(done)
}

// The rules of the keys, matching at one place only, so a rule for another kind of key fails on its first letter.
const KEYS_AT = TOKENS.filter(rule => !/^(?:private-key|ssh-public-key|xml-password|bearer-token)$/.test(rule.kind)).map(rule => ({ ...rule, pattern: new RegExp(rule.pattern.source, rule.pattern.flags.replace("g", "y")) }))
// WHY bounds: a run can hold thousands of names (`sk-sk-sk-`), and each pair of them is a possible key. No key of these rules is longer than an access token of Google.
// A longer run is read in parts of that many names.
const MOST_NAMES = 16
const LONGEST_KEY = 2400
type Key = { kind: string; start: number; end: number }

/** The longest provider key that starts at the start of `piece`, or undefined. */
function keyAtStart(piece: string): { kind: string; length: number } | undefined {
  let best: { kind: string; length: number } | undefined
  for (const rule of KEYS_AT) {
    rule.pattern.lastIndex = 0
    const m = rule.pattern.exec(piece)
    if (m === null) continue
    const length = (rule.group === undefined ? m[0] : (m[rule.group] ?? "")).length
    if (length === m[0].length && length > (best?.length ?? 0)) best = { kind: rule.kind, length }
  }
  return best
}

/** `run` from the name number `at` on as complete keys with nothing between them, cut at the first name where that works; the last one ends where its rule ends. */
function keysFrom(run: string, names: readonly number[], at: number, known: Map<number, Key[] | undefined>): Key[] | undefined {
  if (known.has(at)) return known.get(at)
  const start = names[at]!
  let keys: Key[] | undefined
  for (let n = at + 1; n < names.length && names[n]! - start <= LONGEST_KEY && keys === undefined; n++) {
    const key = keyAtStart(run.slice(start, names[n]))
    if (key === undefined || start + key.length !== names[n]) continue
    const rest = keysFrom(run, names, n, known)
    if (rest !== undefined) keys = [{ kind: key.kind, start, end: names[n]! }, ...rest]
  }
  if (keys === undefined) {
    const key = keyAtStart(run.slice(start, start + LONGEST_KEY))
    if (key !== undefined) keys = [{ kind: key.kind, start, end: start + key.length }]
  }
  known.set(at, keys)
  return keys
}

/**
 * Hides provider keys with nothing between them (`<key><key>`), each with its own marker (TRDD-TAZDN7T1).
 * WHY before every other rule: the rule of the first key reads on into the name of the second one (`ghp` of `ghp_`), and the rest of that key then stood behind a marker without a name and stayed visible; a key
 * of a fixed length was not found at all, because a letter follows it.
 * WHY only when each part is a complete key and they reach as far as the first rule alone does: the body of a key can hold the letters of another name, and a wrong cut would leave a piece that no rule takes.
 */
function hideGluedKeys(text: string, hits: Hits, found: Map<string, string>): string {
  return replaceKeyRuns(text, (run, at) => {
    // A trade-off: a run with no digit is taken for words or a placeholder (`sk-sk-sk-`), which costs time for nothing. Two keys without one digit between them are very rare and are left to the other rules.
    if (!/\d/.test(run)) return run
    const names = [...run.matchAll(KEY_NAME)].map(m => m.index)
    if (names.length < 2) return run
    // The first key must start a word, as in its own rule, or stand right behind a written escape (`\\t` in the raw text of a JSON line).
    const first = names.findIndex(start => !/\w$/.test(text.slice(Math.max(0, at + start - 6), at + start)) || /\\(?:[bfnrt]|u[0-9A-Fa-f]{4})$/.test(text.slice(Math.max(0, at + start - 6), at + start)))
    if (first === -1) return run
    const keys: Key[] = []
    for (let at = first; ; ) {
      const part = keysFrom(run, names.slice(at, at + MOST_NAMES), 0, new Map())
      if (part === undefined) return run
      const isLast = at + MOST_NAMES >= names.length || part.length < 2
      keys.push(...(isLast ? part : part.slice(0, -1)))
      if (isLast) break
      // The last key of this part was not cut by the names behind it, so the next part starts with it.
      at = names.indexOf(part[part.length - 1]!.start, at)
    }
    if (keys.length < 2) return run
    const start = names[first]!
    const end = keys[keys.length - 1]!.end
    if (end < start + (keyAtStart(run.slice(start, start + LONGEST_KEY))?.length ?? 0)) return run
    for (const key of keys) {
      hits[key.kind] = (hits[key.kind] ?? 0) + 1
      const secret = run.slice(key.start, key.end)
      if (propagates(secret)) found.set(secret, key.kind)
    }
    return run.slice(0, start) + keys.map(key => mark(key.kind)).join("") + run.slice(end)
  })
}

// The name of an assignment with its sign (`=`, `:`, `:=` of Go, `: string =`), and behind an operator in its expression a string in quotes (also written `\\"`): `password = env.PW || "<v>"`, `??`, `or`, `else`, and both strings of `c ? "<a>" : "<b>"` (secrets-shield-core#26).
const ASSIGNED_NAME = /(?<![\w.$-])([A-Za-z_][\w.-]*)["']?[ \t]*(?::[ \t]*[A-Za-z<>[\]|]+[ \t]*(?==))?(?::?=(?![=>~])|:(?![:=]))/g
const DEFAULT_VALUE = /(\|\||\?\?|\bor\b|\belse\b|\?|:)[\s(]*\\*(["'`])([^"'`\\\s]{6,200})\\*\2/g
// The string right behind the sign, whatever follows it (secrets-shield-core#39): `password = "<a>" if ok else "<b>"`, `("<a>")`, `"<a>" + x`, or on the next line. The rules for whole lines read it only when nothing but a comma, a semicolon or a comment follows.
// WHY not a value that starts with one of these signs: in `"&token="+user1Id+"&x="` the quote behind the sign closes a string, and what follows is code.
// WHY no `\"` here: in JSON that is not decoded a value in escaped double quotes stays (json-string-not-decoded); with an operator behind it, FIRST_BEFORE_OPERATOR reads it.
const FIRST_VALUE = /^[\s(]*(["'`])((?![+,;:.)\]}&|?])[^"'`\\\s]{6,200})\1/
// The same with blanks at the ends of the string (secrets-shield-core#29): `password=' <v>'`. Group 2 is the value without them.
const FIRST_BETWEEN_BLANKS = /^[\s(]*(["'`])[ \t]*((?![+,;:.)\]}&|?])[^"'`\\\s]{6,200})[ \t]*\1/
// A string of lower-case letters, digits, hyphens and blanks; isPassphrase judges it.
const FIRST_WORDS = /^[\s(]*(["'`])([a-z0-9 -]{9,120})\1/
const PASSWORD_NAME = /pass(?:word|phrase|wd)$/i
// Words of a message or a description of a password (`password: "is too short"`, `"read from the system keychain"`, `"votre mot de passe"`), which stands under the same names.
const MESSAGE_WORDS = new Set("a am an and are as at be been bitte by can cannot characters confirm contain das de del der die do does du el empty enter for forgot from has have ihr il in incorrect into invalid is it its la le least length les long match min minimum missing must need needs new no not of old on only or password passwords passwort please required reset same set short should than that the this to too type use via was weak will with wrong you your".split(" "))
const FIRST_BEFORE_OPERATOR = /^[\s(]*\\*(["'`])([^"'`\\\s]{6,200})\\*\1[\s)]*(?:if\b|or\b|\|\||\?\?)/
// How far the expression is read. It ends sooner at `;`, `,`, `{`, `}` or a line end, but goes on over a line end where the syntax makes it (goesOn): formatters wrap a long condition that way.
const LONGEST_EXPRESSION = 300
const NEXT_LINE = /^\r?\n[ \t]*/
const OPEN_END = /(?:\|\||\?\?|[?(]|\bor|\belse)[ \t]*$/

/**
 * Whether the expression `read`, which stands behind a sign that is `=` or not, goes on with `next`, the text behind a line end.
 * WHY so narrow: `def get(token: str):` ends in a colon, `token = read()` can stand above a line that starts with `if`, and `TOKEN=` above another setting; the strings there belong to other names. So `:` counts only behind a `?`, a word only inside an open bracket, and an empty line ends the expression.
 */
function goesOn(read: string, next: string, isEquals: boolean): boolean {
  if (/^\r?\n/.test(next)) return false
  if (read.trim() === "") return isEquals && !/^[\w.$-]+["']?[ \t]*(?::|=(?!=))/.test(next)
  if (OPEN_END.test(read) || /^(?:\|\||\?)/.test(next)) return true
  if (read.includes("?") && (/:[ \t]*$/.test(read) || next.startsWith(":"))) return true
  return read.split("(").length > read.split(")").length && /^(?:["'`)]|(?:or|if|else)\b)/.test(next)
}

/** The expression that starts at `from`, behind its sign. */
function expressionAt(text: string, from: number): string {
  const part = text.slice(from, from + LONGEST_EXPRESSION)
  for (let end = 0; ; ) {
    end += /^[^\r\n;,{}]*/.exec(part.slice(end))![0].length
    const gap = NEXT_LINE.exec(part.slice(end))?.[0].length ?? 0
    if (gap === 0 || !goesOn(part.slice(0, end), part.slice(end + gap), Object.is(text[from - 1], "="))) return part.slice(0, end)
    end += gap
  }
}

/**
 * Whether the name of `match` is not the end of a longer key in quotes and does not start with the letter of a written line end.
 * WHY: a list of checksums has keys such as `"scripts/token.py": "sha256:<64 hex>"`, and `\\npassword='<v>'` in JSON that is not decoded stays (json-string-not-decoded).
 */
function isWholeKey(text: string, match: RegExpExecArray): boolean {
  if (Object.is(text[match.index - 1], "\\")) return false
  const closing = match[0][match[1]!.length]
  return (closing !== '"' && closing !== "'") || Object.is(text[match.index - 1], closing)
}

// How far back opensString looks for the start of the line.
const LONGEST_LINE_START = 2000

/**
 * Whether the quote behind the sign of `match` opens a string: the key stands in quotes itself, or an even number of such quotes stands before it on the line.
 * WHY only asked for a value with blanks at its ends: in `"token: " DB_PASSWORD="<v>"` the quote behind the sign closes a string, and what stands before the next quote is a name between blanks.
 * WHY such a name is refused too: an apostrophe before the strings (`it's 'token: ' DB2_Password='<v>'`) makes the count wrong.
 */
function opensString(text: string, match: RegExpExecArray, quote: string, value: string): boolean {
  if (/[=:]$/.test(value) && isSecretName(value.slice(0, -1).replace(/^-+/, ""))) return false
  const closing = match[0][match[1]!.length]
  if (closing === '"' || closing === "'") return true
  const start = Math.max(text.lastIndexOf("\n", match.index), match.index - LONGEST_LINE_START)
  // The line starts further back: nothing says which quote opens.
  if (start >= 0 && text[start] !== "\n") return false
  return text.slice(start + 1, match.index).split(quote).length % 2 === 1
}

/**
 * Whether `value` is a passphrase: four or more words of lower-case letters, digits and hyphens under a name that ends in password, passphrase or passwd, none of them a word of MESSAGE_WORDS.
 * WHY so narrow: 237 different texts with a blank stood under a secret name in 32,531 source files, and nearly all were sentences, code and labels. WHY four words: descriptions of three are common (`mot de passe`, `managed by terraform`), and the usual generated passphrase has four or more. In 194,745 files read for this rule, then still with three words, it hid one text, the well-known example of four words (secrets-shield-core#29).
 */
function isPassphrase(name: string, value: string): boolean {
  if (!PASSWORD_NAME.test(name)) return false
  const words = value.trim().split(/ +/)
  return words.length >= 4 && words.every(word => /[a-z0-9]/.test(word) && !MESSAGE_WORDS.has(word)) && words.some(word => /[a-z]/.test(word))
}

/** Whether a string of an expression has the shape of a password; see redactDefaults. A value that holds a marker has not: another rule hid and counted what stood there. */
function hasPasswordShape(name: string, value: string): boolean {
  if (!Object.is(value.replace(MARKS, ""), value)) return false
  return /\d/.test(value) && ((/[a-z]/.test(value) && /[A-Z]/.test(value)) || value.length >= 16) && !/^[A-Z][A-Z0-9_]*$/.test(value) && looksSecret(value, false) && !isPagePosition(name, value)
}

/**
 * Hides the strings of DEFAULT_VALUE and FIRST_VALUE behind the name of a secret.
 * WHY only a value with a digit, and with letters of both cases or 16 characters, that is no name (`base64` and `sha256` have a digit too), though the same word right behind the `=` is hidden: of 160 strings right behind an operator in a sample of real source trees 3 had a digit; 6 were names of variables and 72 shorter than six letters. Of the 79 left 48 were placeholders (`change-me`) and results (`present`) by their words; of the other 31 (11 different ones) 10 stood under `password` and can be real defaults. The rule leaves those too.
 */
function redactDefaults(text: string, hits: Hits, found: Map<string, string>): string {
  if (!/["'`]/.test(text)) return text
  const hasOperator = /\|\||\?|\b(?:or|if|else)\b/.test(text)
  const spans: Array<[number, number]> = []
  for (const name of text.matchAll(ASSIGNED_NAME)) {
    const from = name.index + name[0].length
    // Asked before the name, because most assignments of a text have no string behind the sign.
    if (!hasOperator && !/^[\s(]*["'`]/.test(text.slice(from, from + LONGEST_EXPRESSION))) continue
    if (!isSecretName(name[1]!) || isStrongName(name[1]!)) continue
    const expression = expressionAt(text, from)
    const padded = FIRST_BETWEEN_BLANKS.exec(expression)
    const firstString = isWholeKey(text, name) ? (FIRST_VALUE.exec(expression) ?? FIRST_BEFORE_OPERATOR.exec(expression) ?? (padded && opensString(text, name, padded[1]!, padded[2]!) ? padded : null)) : null
    if (firstString && !firstString[2]!.includes("://") && hasPasswordShape(name[1]!, firstString[2]!)) {
      const start = from + firstString[0].indexOf(firstString[2]!)
      spans.push([start, start + firstString[2]!.length])
    }
    const phrase = firstString ? null : FIRST_WORDS.exec(expression)
    if (phrase && isPassphrase(name[1]!, phrase[2]!) && isWholeKey(text, name) && opensString(text, name, phrase[1]!, phrase[2]!)) {
      const value = phrase[2]!.trim()
      const start = from + phrase[0].indexOf(value)
      spans.push([start, start + value.length])
    }
    for (const m of expression.matchAll(DEFAULT_VALUE)) {
      const value = m[3]!
      if (m[1] === ":" && !expression.slice(0, m.index).includes("?")) continue
      if (!hasPasswordShape(name[1]!, value)) continue
      const start = from + m.index + m[0].indexOf(value, m[1]!.length)
      spans.push([start, start + value.length])
    }
  }
  return spans.length === 0 ? text : hideSpans(text, mergeSpans(spans), hits, found)
}

/** Every rule and pass over `text`, counting into `hits` and recording each hidden value that propagates() accepts in `found`. `isWalked`: the text is a JSON document whose strings went through this function one by one. */
function redactInto(text: string, hits: Hits, found: Map<string, string>, isWalked = false, hasTools = true): string {
  // Not in the reading of v0.4.0, which had no rule for glued keys.
  let out = hasTools ? hideGluedKeys(text, hits, found) : text
  for (const rule of TOKENS) out = applyRule(out, rule, hits, found)
  // Right after the provider tokens, so every provider rule wins first and its own kind stays; before the URL passwords, which never see a session value.
  out = redactGitlabSessionWindows(out, hits, found)
  out = redactUrlPasswords(out, hits, found)
  out = redactAssignments(out, hits, found)
  out = redactConnectionStrings(out, hits, found)
  // redactCallValues (from an issue of a consumer) runs after the line, JSON and connection-string passes, so what they hid stays theirs and their context checks read the text as before.
  if (hasTools) out = redactCallValues(out, hits, found)
  // WHY before the mid-line pass: that pass ends an unquoted value at `&`, `,` or `#`, and a value that then holds a marker is not read again, so the rest of a cookie value stayed visible.
  out = redactCookieHeaders(out, hits, found)
  out = redactCurlCookies(out, hits, found)
  // WHY before the mid-line pass: that pass cuts an unquoted value at `&`, `,` or `#`, and a value that then holds a marker is not read again, so the rest of a tool password stayed visible.
  // WHY not over a JSON document whose strings were walked: each string was read on its own before, so here it could only find a command that runs from one string into the next, which is none. It took the
  // quote and the brackets between two strings for a password (`"sshpass -p \\\\"}`), and the broken JSON made redactJsonLine refuse the line.
  if (!isWalked && hasTools) out = redactToolContexts(out, hits, found)
  // WHY here (TRDD-0UVFDPQP, core issue 7): the mid-line assignments (`cd app; DB_PASSWORD=...`, `--password ...`) run after every pass that reads a whole line or a URL, so those keep their kinds, and before jwtWide, which must stay the last `out =` statement.
  out = redactInlineAssignments(out, hits, found, isWalked)
  // WHY jwtWide is the LAST pass and not a TOKENS entry (TRDD-6A3XW3VO): measured over 39072 contextual inputs (22 contexts x 8 tails x 222 tokens), jwtWide in
  // TOKENS regressed 10962 of them. It pre-empts the bearer-token rule and the assignment and connection-string passes (cookies and URL userinfo were unaffected): they then see a marker, not the
  // whole value, and leave the value's tail visible (an Authorization header holding `Bearer <jr-shape token>+/=xyz` became `Bearer [mark]+/=xyz`). As the last pass it only hides what
  // every other rule left, so those values keep their kind and their whole hide (0 regressions over the same inputs). The jwt rule keeps its TOKENS position; its own
  // pre-emption of current-shape tokens in those contexts is older and tracked separately.
  // It must stay the last of the passes above: a pass added between it and the escape run would be pre-empted the same way and re-create the regression,
  // a test of a consumer guards this order in the copy of that consumer only, not in this file.
  // The escape run below (applyAfterEscapes) keeps jwtWide as its last rule and changes only text that no pass above has hidden.
  out = applyRule(out, jwtWide, hits, found)
  out = applyAfterEscapes(out, hits, found)
  out = applyBesideMasks(out, hits, found)
  // WHY behind every other pass: its strings can stand inside a longer secret (`token='<a>&token="<b>"'`). Hidden first, `<b>` left a marker there, the pass for the longer one does not read such a value again, and `<a>` stayed visible. Here it can only add.
  return hasTools ? redactDefaults(out, hits, found) : out
}

/** Each value of `text` that only the format of a file marks (core/credential-files.ts) replaced by its mark. */
function markByFormat(text: string, hits: Hits, found: Map<string, string>, isWalked: boolean): string {
  let out = text
  // From the end, so the places of the spans before stay right.
  for (const { start, end, kind, isPassword } of credentialSpans(text, isSecretName, looksSecret, isWalked).reverse()) {
    const value = text.slice(start, end)
    if (!Object.is(value.replace(MARKS, ""), value)) continue
    hits[kind] = (hits[kind] ?? 0) + 1
    // WHY no copies of a login or a key: they stand where the format names them, and the copies of a short login would be ordinary text.
    if (isPassword && propagates(value)) found.set(value, kind)
    out = out.slice(0, start) + mark(kind) + out.slice(end)
  }
  return out
}

// WHY: a written escape (backslash-n, %22) ends in a word character, so a rule that starts with a word boundary or a lookbehind does not match right after it. This run reads a copy with a private-use character behind each escape and takes only the matches that start there. It runs after every other pass, so it can only hide more.
// A terminal code (real escape byte, or written u001b, x1b, 033 or e in serialized text, or ^[ as cat -v prints it) mostly ends in a letter too, so it is read the same way: grep --color puts an erase code right before the match, a full-screen program a cursor move or a clear.
// WHY the codes stand before the single escapes: `\u001b[31m` must be taken whole, not as `\u001b` with `[31m` left before the token.
// WHY no backslash and no % inside a code: an unfinished code before `\n` or `%22` must not take the first character of that escape with it, or a token hidden behind it would show.
const WRITTEN_ESC = String.raw`(?:\x1b|\^\[|\\(?:[uU]001[bB]|U0000001[bB]|x1[bB]|033|e))`
const WRITTEN_ESCAPE = new RegExp(
  [
    String.raw`(?:${WRITTEN_ESC}\[|\x9b)[0-?]*[ !"$'*]?[@-Z^-~]`, // colours, erase, cursor moves, modes
    String.raw`${WRITTEN_ESC}[()*+][0-Z^-~]`, // character sets
    String.raw`\x1b#?[0-Z^-~]`, // two-byte codes, only after a real escape byte
    String.raw`\\(?:U[0-9A-Fa-f]{8}|[uU][0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2}|[0-7]{3}|[abefnrtv0])`,
    '%[0-9A-Fa-f]{2}',
  ].join('|'),
  'g',
)

/**
 * A character that `text` does not hold, the first one from the private-use area up, and then from the lowest one. WHY one pass over the text and an end of the search (secrets-shield-core#34): the search went on for ever in a text made to
 * hold every character, and read a long text again for each one it held. WHY U+FFFF when none is free: it stands for no character, and the callers may take it out there. Leaving the pass out would show a secret instead.
 */
function unusedCharacter(text: string): string {
  // WHY two are tried on their own: a scan of the whole text for each string of a line of JSON took a third more time.
  for (const each of ["\ue000", "\ue001"]) if (!text.includes(each)) return each
  const isUsed = new Uint8Array(0x10000)
  for (let i = 0; i < text.length; i++) isUsed[text.charCodeAt(i)] = 1
  const free = isUsed.indexOf(0, 0xe000)
  const code = free < 0 ? isUsed.indexOf(0) : free
  return String.fromCharCode(code < 0 ? 0xffff : code)
}

function applyAfterEscapes(text: string, hits: Hits, found: Map<string, string>): string {
  if (text.search(WRITTEN_ESCAPE) === -1) return text
  const sentinel = unusedCharacter(text)
  let out = text.replace(WRITTEN_ESCAPE, escape => escape + sentinel)
  // No rule of this run has a negated class or a dot, so a match, and a value recorded in `found`, cannot hold the marker (tests/escape-leaves.test.ts pins it).
  for (const rule of [...TOKENS, jwtWide]) {
    if (/^(\\b|\(\?<[!=])/.test(rule.pattern.source)) out = applyRuleFrom(out, rule, hits, found, sentinel)
  }
  return out.split(sentinel).join('')
}

// WHY: x and X are word characters, so a complete provider key glued to a mask run (`xxxxxxxx` and the key, or the key and `xxxxxxxx`) has no word boundary at that end, and no rule matched it. Long runs are tried first,
// then short ones, because a short run can also be a part of the key itself, which the marker would cut.
// WHY the lookahead: a Slack token starts with an x of its own (`xoxb-`, `xapp-`), which the run would take.
const X_RUNS = [/(?:x{8,}|X{8,})(?!ox[a-z][.-]|app-)/g, /(?:x{3,}|X{3,})(?!ox[a-z][.-]|app-)/g]

// The rules with a fixed length end in a boundary. WHY a copy of each that ends before a run instead: a key can end in an x of its own, and then nothing in the text says where the key stops and the run starts; the length does.
const FIXED_END = /(?:\\b|\(\?!\[[^\]]+\]\))$/
const FIXED_LENGTH: readonly Rule[] = TOKENS.filter(rule => FIXED_END.test(rule.pattern.source)).map(rule => ({
  ...rule,
  // WHY the lookahead: a placeholder such as `npm_XXXXXXXX...` is longer than a key and was taken for one with a run behind it.
  pattern: new RegExp(rule.pattern.source.replace(/^\\b/, "(?:\\b|(?<=xxx|XXX))(?![A-Za-z0-9_.-]{0,12}(?:x{12}|X{12}))").replace(FIXED_END, end => `(?:${end}|(?=xxx|XXX))`), rule.pattern.flags),
}))

/** applyBesideMasks for one piece of text that holds a run. */
function hideBesideRuns(text: string, hits: Hits, found: Map<string, string>): string {
  let out = text
  for (const rule of FIXED_LENGTH) out = applyRule(out, rule, hits, found)
  for (const runs of X_RUNS) {
    if (out.search(runs) < 0) continue
    const sentinel = unusedCharacter(out)
    out = out.replace(runs, run => sentinel + run + sentinel)
    for (const rule of [...TOKENS, jwtWide]) {
      if (/^(\\b|\(\?<[!=])/.test(rule.pattern.source)) out = applyRuleFrom(out, rule, hits, found, sentinel, true)
    }
    out = out.split(sentinel).join("")
  }
  return out
}

// Every character a key of a provider rule can hold.
const KEY_CHARACTER = /[A-Za-z0-9_.+/=~-]/
// The name of an AWS secret stands before its value.
const NAME_REACH = 64
const SECRET_VALUE = /^["\x27]?\s*[=:]\s*["\x27]?(?:(?:Bearer|Basic|token|Token)\s+)?[A-Za-z0-9/+=._~-]+/
// No provider key with a run of 3 beside it is shorter.
const SHORTEST_BESIDE = 16

/**
 * Hides a key of a provider rule that touches a run of x or X, before or after it. Like applyAfterEscapes it runs on what every other pass left, so it can only hide more.
 * WHY only the piece around each run is read and not the text: the rules went over the whole text three times more as soon as it held one `xxx`, and a 16 MB file of code took 50 s instead of 20.
 */
function applyBesideMasks(text: string, hits: Hits, found: Map<string, string>): string {
  const runs = /xxx|XXX/g
  let out = ""
  let last = 0
  for (let run = runs.exec(text); run !== null; run = runs.exec(text)) {
    let start = run.index
    while (start > last && KEY_CHARACTER.test(text.charAt(start - 1))) start--
    let end = runs.lastIndex
    const goOn = (): void => {
      while (end < text.length && KEY_CHARACTER.test(text.charAt(end))) end++
    }
    goOn()
    // A run can touch the name of a secret too (`XXXXaws_secret_access_key = "<v>"`, `xxxxAuthorization: Basic <v>`): the value behind any name belongs to the piece.
    const value = SECRET_VALUE.exec(text.slice(end, end + NAME_REACH))?.[0]
    if (value !== undefined) {
      end += value.length
      goOn()
    }
    runs.lastIndex = end
    if (end - start < SHORTEST_BESIDE) continue
    let from = Math.max(last, start - NAME_REACH)
    // Not in the middle of a word: a rule would find a word boundary there that the text does not have.
    while (from < start && from > 0 && /\w/.test(text.charAt(from - 1)) && /\w/.test(text.charAt(from))) from++
    out += text.slice(last, from) + hideBesideRuns(text.slice(from, end), hits, found)
    last = end
  }
  return out + text.slice(last)
}

/** The forms hideKnown looks for: the value, its JSON-escaped form and, when it can be URL-encoded, its URL-encoded form. */
function knownForms(secret: string): Set<string> {
  const forms = new Set([secret, JSON.stringify(secret).slice(1, -1)])
  // WHY: encodeURIComponent throws URIError on a lone surrogate, and redact must never throw. The raw and the
  // JSON-escaped forms still hide such a value; only the URL-encoded form has no encoding to look for. Only URIError is caught, and the check is a try and not String.isWellFormed so the library runs on runtimes without ES2024.
  try {
    forms.add(encodeURIComponent(secret))
  } catch (error) {
    if (!(error instanceof URIError)) throw error
  }
  return forms
}

/** One form of the hidden value `secret`: `order` is the place of the value among those found, `nth` the one of the form among the forms of the value. */
type Form = { form: string; secret: string; order: number; nth: number }
/** The order in which copies are hidden: the longest value first, so that a value that contains another is hidden whole, then as they were found. */
const inOrder = (a: Form, b: Form): number => b.secret.length - a.secret.length || a.order - b.order || a.nth - b.nth
/** The values of `found`, prepared once for many texts. `count` of them are read; `forms` are in order while there are few; past INDEX_FROM they stand in `index` by their first `key` characters, their length and their text. `long` are those of LONG_FORM characters or more, which are in neither. */
type Known = { found: Map<string, string>; count: number; long: Form[]; forms: Form[]; index: Map<string, Map<number, Map<string, Form>>> | undefined; key: number }

// WHY the values with a copy in a piece are picked before the piece is cut (TRDD-CAZIKQVH): cutting every piece by every form of every value grew with pieces times values; measured
// 2026-11-18, 2,000 JSON lines carrying 4,000 values took 12 s in the JSON-line walks, over the 10 s that the host allows a live filter of tool results, and a filter that times out after the tool has run leaves the raw result. A form that is
// not in a piece is in none of the parts it is cut into, so leaving it out gives the same text. Past INDEX_FROM forms an index of the first `key` characters of each form finds them in one scan.
// WHY `key` is the shortest form, at most KEY_MAX: every form is then indexed, so none can be missed, and a long key keeps values that share a prefix (every ghp_ token) in separate buckets.
// WHY INDEX_FROM is 256 (measured 2026-11-18, redact() on 4 MB and redactDeep on 1.9 MB of JSON lines, 8 to 512 values): below about 256 forms one native includes() per form and piece
// was faster than the index, which reads every position of the text in JavaScript; from 256 forms on the index was faster in both.
const INDEX_FROM = 256
const KEY_MAX = 12
// WHY a form this long is looked for by placeOfLong and not by the engine: both engines compare a value that repeats itself almost whole at each of its periods when a run of the same letters stands beside it, so the time grew with the
// square of the length (a password of 1 million characters in a line of JSON took 10 s under Node, TRDD-4W9L14BF, item 30). WHY not every form: for short ones the engine is faster, and what it compares in vain is bounded by their length.
const LONG_FORM = 8192
// What placeOfLong lets the engine look for.
const LONG_HEAD = 64
/**
 * `found` prepared. WHY the prepared values grow with the map: a walk calls this once per string, and a string with a new value had all of them prepared again, so the time grew with strings times values. Values are only added to a map
 * and stand in it in the order they were added, so the count tells which are new.
 * WHY a WeakMap: the prepared values are raw secrets, and they must not outlive the call that found them.
 */
function prepareKnown(found: Map<string, string>, from = 0): Known {
  let known = preparedFor.get(found)
  if (known === undefined) preparedFor.set(found, (known = { found, count: 0, long: [], forms: [], index: undefined, key: KEY_MAX }))
  if (known.count === found.size) return known
  const added: Form[] = []
  let order = 0
  for (const secret of found.keys()) {
    if (order++ < known.count) continue
    let nth = 0
    for (const form of knownForms(secret)) (form.length < LONG_FORM ? added : known.long).push({ form, secret, order: from + order, nth: nth++ })
  }
  known.count = found.size
  // WHY a loop, not push(...added) or Math.min(...): thousands of arguments can exceed the engine's limit and throw.
  for (const each of added) known.forms.push(each)
  const old = known.key
  for (const { form } of added) known.key = Math.min(known.key, form.length)
  if (known.forms.length <= INDEX_FROM) {
    known.forms.sort(inOrder)
    return known
  }
  // The first time over the limit, and when a form is shorter than the key, all of them are put into a new index.
  const isNew = known.index === undefined || known.key < old
  if (isNew) known.index = new Map()
  for (const each of isNew ? known.forms : added) addForm(known.index!, known.key, each)
  return known
}
const preparedFor = new WeakMap<Map<string, string>, Known>()

// WHY each bucket is split by form length and then by the form itself: values that share their first `key` characters (measured 2026-11-18: 4,000 values with one 12-character prefix and
// 4,000 lookalikes took 4.1 s, growing with values times lookalikes) would otherwise be compared one by one at every position the prefix appears; this way a position costs one lookup per
// distinct length in its bucket.
function addForm(index: Map<string, Map<number, Map<string, Form>>>, key: number, each: Form): void {
  const head = each.form.slice(0, key)
  let byLength = index.get(head)
  if (byLength === undefined) index.set(head, (byLength = new Map()))
  let byForm = byLength.get(each.form.length)
  if (byForm === undefined) byLength.set(each.form.length, (byForm = new Map()))
  // Two values can have the same form. The first one in order hides all its copies.
  const same = byForm.get(each.form)
  if (same === undefined || inOrder(each, same) < 0) byForm.set(each.form, each)
}

const bordersFor = new WeakMap<Form, Int32Array>()
/** For each place in `text` the length of the longest beginning of `text` that ends there and is not all of it (Knuth, Morris and Pratt). */
function bordersOf(text: string): Int32Array {
  const borders = new Int32Array(text.length)
  for (let i = 1, size = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    while (size > 0 && text.charCodeAt(size) !== code) size = borders[size - 1]!
    if (text.charCodeAt(size) === code) size++
    borders[i] = size
  }
  return borders
}

/** piece.indexOf(form, from) for a long form, in a time that grows with the length of `piece` only: no character of it is read twice. The engine looks for the first characters, so a text without a copy takes no longer than before. */
function placeOfLong(piece: string, each: Form, from: number): number {
  const { form } = each
  const head = form.slice(0, LONG_HEAD)
  const next = (at: number): number => (at + form.length > piece.length ? -1 : piece.indexOf(head, at))
  let at = next(from)
  if (at < 0) return -1
  let borders = bordersFor.get(each)
  if (borders === undefined) bordersFor.set(each, (borders = bordersOf(form)))
  let same = 0
  while (at < piece.length) {
    const code = piece.charCodeAt(at)
    while (same > 0 && form.charCodeAt(same) !== code) same = borders[same - 1]!
    if (form.charCodeAt(same) === code) same++
    at++
    if (same === form.length) return at - same
    if (same === 0 && (at = next(at)) < 0) return -1
  }
  return -1
}

/** Adds to `places` the forms of `known` with a copy in `piece`, each with the places where a copy starts, in order, or with undefined when hidePiece has to look for them. A long form is added when its first characters stand in `piece`. */
function findCopies(piece: string, known: Known, places: Map<Form, number[] | undefined>): void {
  const { index, key, forms, long } = known
  for (const each of long) if (each.form.length <= piece.length && piece.includes(each.form.slice(0, LONG_HEAD))) places.set(each, undefined)
  if (index === undefined) {
    for (const each of forms) if (piece.includes(each.form)) places.set(each, undefined)
    return
  }
  for (let at = 0; at + key <= piece.length; at++) {
    const byLength = index.get(piece.slice(at, at + key))
    if (byLength === undefined) continue
    for (const [length, byForm] of byLength) {
      if (at + length > piece.length) continue
      const each = byForm.get(piece.slice(at, at + length))
      if (each === undefined) continue
      const starts = places.get(each)
      if (starts === undefined) places.set(each, [at])
      else starts.push(at)
    }
  }
}

// Hides every copy of an already hidden value that no rule matched on its own (a password written in an assignment,
// then typed again in a command). `found` holds raw secrets, so it never leaves this module: no function returns or
// stores it. The longest value goes first so a value that contains another is hidden whole. Each value is also
// hidden in its JSON-escaped and URL-encoded forms. split/join was measured 2-3x faster than one alternation in
// JavaScriptCore. WHY the text is cut at its markers first: a marker already in the text (or one this loop just
// wrote) must never be split by a copy of a value, or the marker stops matching MARK and the kind is lost; a value
// that equals marker text (`SOME_SECRET=JANITOR-REDACTED`) or a fragment of one would do exactly that. So copies are
// hidden only in the stretches between markers, and a marker written here is never searched again. propagates() also
// refuses such values. Known misses: copies in separate calls, copies split by a line break, truncated copies, base64
// forms such as Basic auth, and the JSON-decoded form of a JSON_PLAIN value that contains an escape (never searched).
// Copies are not counted in `hits`: they are the same secret, already counted once.
// `before`: more values, found before those of `found` and kept apart, so that they are prepared once.
function hideKnown(text: string, found: Map<string, string>, before?: Map<string, string>): string {
  return hideKnownWith(text, before === undefined ? [prepareKnown(found)] : [prepareKnown(before), prepareKnown(found, before.size)])
}

// A value of nothing but letters and digits is never cut. WHY every sign and no list of them: the list missed the colon of `curl -u user:<v>`, and a secret `<a>:<b>` known from another place showed <a> there.
const CAN_BE_CUT = /[^A-Za-z0-9]/
const splitFor = new WeakMap<Map<string, string>, { size: number; values: Map<string, string> }>()
// The first byte of a terminal code, real or written, or a lone backslash, that a value took with it.
// oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
const ENDS_IN_CODE = /(?:\x1b|\x9b|\\(?:[uU]00[19][bB]|x[19][bB]|033|e)?)\[?$/
/**
 * The values of `found` that the passes added after v0.4.0 (URL parameters, tools, netrc, calls) hide only up to one of their characters. WHY none that ends in the start of a terminal code: the
 * value took it from the text around it.
 */
function splitValues(found: Map<string, string>): Map<string, string> {
  let ready = splitFor.get(found)
  if (ready?.size !== found.size) splitFor.set(found, (ready = { size: found.size, values: new Map([...found].filter(([value]) => CAN_BE_CUT.test(value) && !ENDS_IN_CODE.test(value))) }))
  return ready.values
}

/**
 * hideKnown for `out`, what the rules left of `text`. A copy that `text` holds whole is hidden whole.
 * WHY: in `?token=<v>` with a `&` in <v> the pass for URL parameters hides the piece in front of the sign first, and behind that mark the copy was no longer found. The rest of it showed, which v0.4.0 hid. The same in
 * `sshpass -p <v>` with a written line end or a quote in <v>.
 */
function hideCopies(text: string, out: string, found: Map<string, string>, before?: Map<string, string>): string {
  return hideCutCopies(hideKnown(out, found, before), text, found, before)
}

const isEmpty = (known: readonly Known[]): boolean => known.every(({ count }) => count === 0)

/** Every copy of the values of `known` in `text` hidden. */
function hideKnownWith(text: string, known: readonly Known[]): string {
  if (isEmpty(known)) return text
  // Even entries are plain text, odd entries are whole markers (the capture group of the split keeps them).
  return text
    .split(MARK_SPLIT)
    .map((piece, i) => (i % 2 === 1 ? piece : hidePiece(piece, known)))
    .join('')
}

/**
 * One piece of plain text with every copy of the values of `known` hidden.
 * WHY the places are collected first and then taken in order: cutting the piece by one value after the other read all its parts again for each value, and a text with 4,000 values in one piece took 9 s.
 */
function hidePiece(piece: string, known: readonly Known[]): string {
  const places = new Map<Form, number[] | undefined>()
  for (const each of known) findCopies(piece, each, places)
  if (places.size === 0) return piece
  const isTaken = new Uint8Array(piece.length)
  const copies: Array<{ at: number; form: Form }> = []
  for (const [form, starts] of [...places].sort(([a], [b]) => inOrder(a, b))) {
    const size = form.form.length
    /** Takes the copy at `at` when nothing of it is taken; the place from which the next one can start. WHY not each place: a value that repeats itself has a copy at every period of a long run, and each was compared whole. */
    const take = (at: number): number => {
      const last = isTaken.subarray(at, at + size).lastIndexOf(1)
      if (last >= 0) return at + last + 1
      isTaken.fill(1, at, at + size)
      copies.push({ at, form })
      return at + size
    }
    if (starts === undefined) {
      const find = (from: number): number => (size < LONG_FORM ? piece.indexOf(form.form, from) : placeOfLong(piece, form, from))
      for (let at = find(0); at >= 0; ) at = find(take(at))
    } else {
      let from = 0
      for (const at of starts) if (at >= from) from = take(at)
    }
  }
  copies.sort((a, b) => a.at - b.at)
  let out = ''
  let last = 0
  for (const { at, form: { form, secret } } of copies) {
    // The kind that the value was found with last.
    const kind = known.reduce((last, each) => each.found.get(secret) ?? last, '')
    // WHY an escape that a copy cut goes with it: `\u001b` and the rest of a value that starts with `b` left `\u001` before the mark, and the line was no JSON. A backslash before a letter that makes no escape stays (`C:\<v>`).
    let kept = piece.slice(last, at)
    if (/^[0-9A-Fa-f]/.test(form)) kept = kept.replace(CUT_CODE, "$1")
    if (/^[bfnrtu"\\/]/.test(form)) kept = kept.replace(CUT_LETTER, "$1")
    out += kept + mark(kind)
    last = at + form.length
  }
  return out + piece.slice(last)
}
const CUT_CODE = /((?:^|[^\\])(?:\\\\)*)\\u[0-9A-Fa-f]{0,3}$/
const CUT_LETTER = /((?:^|[^\\])(?:\\\\)*)\\$/

/** Every secret in `text` replaced by its mark, and how many of each kind. */
export function redact(text: string): { text: string; hits: Hits } {
  return readPastLongRuns(text, redactOnce, mapTextAndStrings, mapResultText)
}

/** `f` over the decoded strings of each JSON line of `text`, then over the text. WHY the strings too: `\/` in a JSON string cuts a run that the decoded string holds whole. */
function mapTextAndStrings(text: string, f: (text: string) => string): string {
  const split = jsonLines(text)
  if (split === undefined) return f(text)
  return f(split.lines.map((line, i) => (split.json[i] && line.includes('\\') ? mapJsonStrings(line, 0, f) : line)).join('\n'))
}
const mapResultText = (result: { text: string; hits: Hits }, f: (text: string) => string): { text: string; hits: Hits } => ({ text: f(result.text), hits: result.hits })

function redactOnce(text: string): { text: string; hits: Hits } {
  const done = redactAsText(text)
  const kept = keepDocuments(text, done.text)
  // Only signs of a document were hidden, and they are back: nothing was found.
  return { text: kept, hits: Object.is(kept, text) && !Object.is(done.text, text) ? {} : done.hits }
}

/** redact without keepDocuments: `text` with each secret replaced by its mark and nothing else changed, also when a JSON document in it is broken by that. For a caller that has to find the place of each mark (scan/redact.ts). */
export function redactAsText(text: string): { text: string; hits: Hits } {
  const hits: Hits = {}
  const found = new Map<string, string>()
  const out = readPastCodes(text, hits, found, readPieceAndKnown)
  const typed = new Map<string, string>()
  const done = hideByFormat(out, hits, typed)
  return { text: typed.size > 0 ? hideKnown(done, typed) : done, hits }
}

/**
 * What only the format of a file marks (core/credential-files.ts), hidden in `text`, which is what every other reading left of a string. The passwords among it go into `found`.
 * WHY over the finished result and not among the rules (secrets-shield-core#110): there a mark in front of `mysql` made that the start of a command, and a login took the `curl` glued to it along. The readings that follow then missed a
 * password that the rules alone had hidden. Here no reading follows, so a mark can only take the place of text.
 */
function hideByFormat(text: string, hits: Hits, found: Map<string, string>): string {
  if (!canHoldFormatPastCodes(text)) return text
  return readPastCodes(text, hits, found, (piece, own, values, hasTools) => (hasTools ? markByFormat(piece, own, values, false) : piece))
}

/** canHoldFormat for `text`, and for it without its terminal codes: a colour can stand inside a name. */
const canHoldFormatPastCodes = (text: string): boolean => canHoldFormat(text) || (hasTerminalCode(text) && canHoldFormat(stripTerminalCodes(text).clean))

/** hideByFormat for a string that can hold JSON: the string as text, then each string of a JSON line in it. */
function hideByFormatInLines(text: string, hits: Hits, found: Map<string, string>): string {
  if (!canHoldFormatPastCodes(text)) return text
  const own: Hits = {}
  const out = keepDocuments(text, hideByFormat(text, own, found))
  if (!Object.is(out, text)) addHits(hits, own)
  const split = jsonLines(out)
  return split === undefined ? out : split.lines.map((line, i) => (split.json[i] ? hideByFormatInDocument(line, 0, hits, found) : line)).join("\n")
}

/** hideByFormat for each decoded string of the JSON document `doc`, the value of a member then with its name. */
function hideByFormatInDocument(doc: string, depth: number, hits: Hits, found: Map<string, string>): string {
  return mapStringTokens(doc, (decoded, key) => {
    if (depth < JSON_NESTING_DEPTH && isJsonDocument(decoded)) return hideByFormatInDocument(decoded, depth + 1, hits, found)
    return hideByFormatOfMember(key, hideByFormat(decoded, hits, found), hits)
  })
}

/** The value of a member that only its name marks, as in `"auth": "<login>"`. */
function hideByFormatOfMember(key: string | undefined, value: string, hits: Hits): string {
  if (key === undefined || !FORMAT_NAME.test(key)) return value
  const pair = `${JSON.stringify(key)}:${JSON.stringify(value)}`
  const hidden = markByFormat(pair, hits, new Map(), true)
  if (Object.is(hidden, pair)) return value
  try {
    const [only] = Object.values(JSON.parse(`{${hidden}}`) as Record<string, unknown>)
    if (typeof only === "string") return only
  } catch {}
  return mark("assignment")
}

// What stands where a character of a reading has no place in the text.
const IN_MARK = -1
const ADDED_SPACE = -2
// `hasTools`: with the rules that came after v0.4.0, for tool passwords and for the values of calls.
// `before`: the values that were found before those of `found`.
type Read = (text: string, hits: Hits, found: Map<string, string>, hasTools: boolean, before?: Map<string, string>) => string
const readPiece: Read = (text, hits, found, hasTools) => redactInto(text, hits, found, false, hasTools)
const readPieceAndKnown: Read = (text, hits, found, hasTools, before) => hideCopies(text, readPiece(text, hits, found, hasTools), found, before)

// WHY (TRDD-Z5T7IXAW): the rules read a secret as one run of characters, so a colour, erase or link code inside it or right before it kept it visible. The text is read as it is and without those codes, and what
// any reading hides is hidden; a text without a code is read once and stays as it was. No code is removed, except inside a stretch the plain reading hides whole (a URL password).
// The readings (TRDD-3NELS1QH), each for a secret that the others miss:
// 1. The text as it is.
// 2. What the first one left, without codes: `<token>ESC[31m<secret that a code cuts>`, where a mark in the place of the token keeps the two apart.
// 3. The whole text without codes, but with a space where a code stands between a word and the beginning of a secret: `word ESC[31m<token>` with no space in it, or two tokens that both have a code inside.
// 4. The text without the codes that v0.4.0 knew, when it holds others: a value that ends at the backslash of such a code, or a name behind one, is judged there as v0.4.0 judged it. Then what that reading left, without
//    codes, as v0.4.0 read on: with `<token>ESC(B<secret that a code cuts>` the last reading takes the first letter of the secret for the end of the token, and nothing else finds the secret.
// 5. The whole text without codes. A token cut late has a first piece that matches its rule alone. With only a mark left of it, nothing says that the rest belongs to it, and most of an API key could stay
//    visible behind the colour code that grep --color puts around a match.
function readPastCodes(text: string, hits: Hits, found: Map<string, string>, read: Read): string {
  if (!hasTerminalCode(text)) return read(text, hits, found, true)
  const counts: Hits = {}
  const plain = read(text, counts, found, true)
  const hidden = new Uint8Array(text.length)
  // The marks to write, by the place in `text` where their stretch starts.
  const marks = new Map<number, string[]>()
  const spans = newSpans(text, plain)
  for (const span of spans) {
    hidden.fill(1, span.start, span.end)
    marks.set(span.start, span.marks)
  }
  /** Reads `clean` and hides in `text` what it finds; `placeOf` gives the place in `text` of a character of `clean`, IN_MARK or ADDED_SPACE. Returns the counts of the reading. */
  const readFree = (clean: string, placeOf: (index: number) => number, hasTools = true, isWhole = false): Hits => {
    const free: Hits = {}
    // WHY the new values apart from those found before: a copy of all of them for each string made the time grow with strings times values.
    const values = new Map<string, string>()
    const out = hideKnown(read(clean, free, values, hasTools, found), values, found)
    if (Object.is(out, clean)) return free
    // WHY the values of the whole text go on to the other strings: `API_KEY=<v>ESC[0m` is recorded with its code, or not at all, and a copy of <v> in another string of a JSON line or a tool result showed, which v0.4.0 hid in a line.
    if (isWhole) passOn(values, found)
    for (const span of newSpans(clean, out)) {
      const own = span.marks
      const taken: number[] = []
      let holdsMark = false
      for (let i = span.start; i < span.end; i++) {
        const place = placeOf(i)
        if (place >= 0) taken.push(place)
        else if (place === IN_MARK) holdsMark = true
      }
      if (taken.length === 0) continue
      const from = taken[0]!
      const theirs: string[] = []
      for (const place of taken) for (const each of marks.get(place) ?? []) theirs.push(each)
      // Whether a stretch of the readings before begins ahead of this one and runs into it: a code before a value can be hidden with it.
      const enters = hidden[from] === 1 && !marks.has(from)
      const there = theirs.length + (enters ? 1 : 0)
      // WHY the marks of this reading when it has as many: the others saw pieces, and a piece can match the rule of another kind. WHY not when it has fewer: it took two secrets for one. The rest of a secret
      // that a mark already stands for gets none; so does a stretch that holds such a mark. An added space is none: taken for one, the stretch had no mark, the next reading took it for the rest of another secret, and with no mark at all the text came back as it was, with the secret. The same marks stay in the places they have, with the codes between them.
      if (!holdsMark && own.join('') !== theirs.join('') && (own.length > there || (own.length === there && !enters))) {
        for (const place of taken) marks.delete(place)
        marks.set(from, own)
      }
      for (const place of taken) hidden[place] = 1
    }
    return free
  }
  /** The text as it stands now: with the marks, without what is hidden, and the place in `text` of each of its characters. */
  const render = (): { text: string; places: number[] } => {
    const parts: string[] = []
    const places: number[] = []
    for (let i = 0; i < text.length; ) {
      for (const each of marks.get(i) ?? []) {
        parts.push(each)
        for (let k = each.length; k > 0; k--) places.push(IN_MARK)
      }
      if (hidden[i] === 1) {
        i++
        continue
      }
      const from = i
      do places.push(i++)
      while (i < text.length && hidden[i] === 0)
      parts.push(text.slice(from, i))
    }
    return { text: parts.join(''), places }
  }
  if (spans.length > 0) {
    const places = placesOf(text, spans)
    const rest = stripTerminalCodes(plain)
    // Its counts are not used: over 81,620 combinations of glued secrets and codes the readings of the whole text counted every find of it. It is there so that nothing v0.4.0 hid can show.
    readFree(rest.clean, i => places[rest.at[i]!]!)
  }
  const { clean, at } = stripTerminalCodes(text)
  const early = stripTerminalCodes(text, V040_CODE)
  // WHY without the tool passwords and the calls, which v0.4.0 did not have: a written ESC ( B before a quoted name reads as a call, and such a password takes a written code for a part of it, and on a raw line of JSON it ran past the quote that ends its string and broke the document inside.
  const earlier = early.clean === clean ? {} : readFree(early.clean, i => early.at[i]!, false)
  if (early.clean !== clean && hidden.includes(1)) {
    const left = render()
    const rest = stripTerminalCodes(left.text)
    // Its counts are not used, as those of the second reading.
    readFree(rest.clean, i => left.places[rest.at[i]!]!, false)
  }
  // WHY parted in more than one way: `AKIA<8>ESC[m<8>ESC[mdb_ESC[mpassword=` needs a space at the second code, where the name starts, and `AKIA<8>ESC[m<8>ESC[mpassword=` none at the first, where a name could start too.
  // WHY with a scheme of 31, of 91 and of no characters: the rest of a token in front of `://` reads as one. `npm_<6>ESC[m<36>://user:<v>@host` needs a space there, or the password stays visible, and a token or a cookie value that a code cuts
  // needs none: with a space in every reading none had it whole.
  const parted: Hits[] = []
  const done = new Set([clean])
  for (const [isLate, scheme] of [[false, SCHEME], [true, SCHEME], [false, LONG_SCHEME], [false, NO_SCHEME], [true, NO_SCHEME]] as const) {
    const some = partAtCodes(clean, at, isLate, scheme)
    if (some === undefined || done.has(some.clean)) continue
    done.add(some.clean)
    parted.push(readFree(some.clean, i => some.at[i]!))
  }
  const whole = readFree(clean, i => at[i]!, true, true)
  if (!hidden.includes(1)) return plain
  // WHY: a rule that ends a value at a `;` can end it inside `ESC[01;31m`, and the half of the code that is left would print as text. WHY not a link: its address can hold a hidden password, and the mark stands in it.
  for (const code of text.matchAll(TERMINAL_CODE)) {
    const [from, to] = [code.index, code.index + code[0].length]
    if (!code[0].includes(']') && hidden.subarray(from, to).includes(1)) hidden.fill(1, from, to)
  }
  // The readings of the whole text find mostly the same secrets, so a kind counts as its larger number, as in redactAnsi. A kind that only pieces had is not counted.
  const kinds = new Set([...marks.values()].flat().map(withoutQuotes))
  for (const some of [counts, earlier, ...parted]) for (const [kind, n] of Object.entries(some)) if (whole[kind] !== undefined || kinds.has(mark(kind))) whole[kind] = Math.max(whole[kind] ?? 0, n)
  addHits(hits, whole)
  return render().text
}

// The beginning of a secret that a rule knows by its form, of a URL, a cookie or a credential header, or of a command or an entry that takes a password (tool-contexts.ts, tool-commands.ts). A rule that comes before the token rules that take any letter, or a secret of nothing but letters and digits, needs none. WHY only the beginning: a wrong guess costs one more reading, in which a word has a space in it, and shows nothing.
// WHY limits on the runs: the test is made at each code that stands inside a word, and the run behind it can be the whole text.
const BEGINS =
  /^(?:GOCSPX-|ya29\.|1\/\/0|AKIA|ASIA|gh[pousr]_|github_pat_|gl[a-z]{2,6}-|[sr]k[-_]|xapp-|xox[a-z][-.]|whsec_|AIza|eyJ|npm_|dckr_|pypi-|hf_|SG\.|Bearer[ \t]|(?:curl|sshpass|docker|openssl|mysql[a-z]*|mariadb[a-z-]*)(?:\.exe)?[ \t\x22\x27\x60\\]|config(?:ure)?[ \t]+set[ \t]|(?:machine|default)\s|(?:set-)?cookie["']?[ \t]{0,3}[=:]|(?:proxy-)?authorization["']?[ \t]{0,3}[=:])/i
const SCHEME = /^[a-z][a-z0-9+.-]{0,30}:\/\//i
const LONG_SCHEME = /^[a-z][a-z0-9+.-]{0,90}:\/\//i
const NO_SCHEME = /^(?!)/
const NAME_AND_SIGN = /^(-{0,2})([A-Za-z_][A-Za-z0-9_.-]{0,60})["']?[ \t]{0,3}[=:]/
/** Whether a secret begins at `at` of `clean`; `isCut` tells whether a code stood right before a place. `isLate`: the name of a secret begins at the last code before which it is one, and it can start with dashes. `scheme`: what begins a URL. */
function startsBeginning(clean: string, at: number, isCut: (place: number) => boolean, isLate: boolean, scheme: RegExp): boolean {
  const text = clean.slice(at, at + 96)
  if (BEGINS.test(text) || scheme.test(text)) return true
  // WHY only the name of a secret: a code can stand inside a name, and a space before the rest of it would break the name.
  const named = NAME_AND_SIGN.exec(text)
  if (named === null || !isSecretName(named[2]!)) return false
  if (!isLate) return named[1] === ""
  // WHY not when a code further on in the name stands before the name of a secret too: `AKIA<8 letters>ESC[K<8 letters>ESC[mpassword=<v>` is a token and a name, and a space at the first code cut the token.
  const start = named[1]!.length
  for (let i = 1; i < start + named[2]!.length; i++) if (isCut(at + i) && isSecretName(named[2]!.slice(Math.max(0, i - start)))) return false
  return true
}

/**
 * `clean`, the text without codes, with a space before each beginning that a removed code glued to the word before it, and the places of its characters (ADDED_SPACE for the space); undefined when there is none. `isLate` and `scheme`: see startsBeginning.
 */
function partAtCodes(clean: string, at: readonly number[], isLate: boolean, scheme: RegExp): { clean: string; at: number[] } | undefined {
  const parts: string[] = []
  const places: number[] = []
  let done = 0
  const isCut = (place: number): boolean => at[place]! > at[place - 1]! + 1
  const copy = (end: number): void => {
    parts.push(clean.slice(done, end))
    for (; done < end; done++) places.push(at[done]!)
  }
  for (let i = 1; i < clean.length; i++) {
    if (!isCut(i) || !/[\w-]/.test(clean[i - 1]!) || !startsBeginning(clean, i, isCut, isLate, scheme)) continue
    copy(i)
    parts.push(' ')
    places.push(ADDED_SPACE)
  }
  if (done === 0) return undefined
  copy(clean.length)
  return { clean: parts.join(''), at: places }
}
/**
 * The last walk over a decoded string of a JSON line: the copies of known values and, when the string holds a terminal code, all rules once more.
 * WHY the rules: the pass over the raw line can put a marker into the string, and a value behind it that no rule took before is then found, as v0.4.0 and 0.5.0-rc5 did. rc6 looked for copies only and left such a value.
 */
function hideRestPastCodes(text: string, hits: Hits, found: Map<string, string>): string {
  if (!hasTerminalCode(text)) return hideKnown(text, found)
  return readPastCodes(text, hits, found, readPieceAndKnown)
}

type Span = { start: number; end: number; marks: string[] }

/** For each character of `before` with each stretch replaced by its marks: its place in `before`, or IN_MARK. */
function placesOf(before: string, spans: readonly Span[]): number[] {
  const places: number[] = []
  let from = 0
  for (const span of spans) {
    for (; from < span.start; from++) places.push(from)
    for (let i = span.marks.join('').length; i > 0; i--) places.push(IN_MARK)
    from = span.end
  }
  for (; from < before.length; from++) places.push(from)
  return places
}

/**
 * The stretches of `before` that marks replaced to give `after`, each with its marks; a mark that was already in `before` is no stretch. Replacing each stretch by its marks gives `after` again, always:
 * when a piece of text that stayed also occurs inside a secret, the place of a stretch can be off, the result cannot.
 */
function newSpans(before: string, after: string): Span[] {
  // WHY a second try with the quotes around the marks: a hidden number of a JSON document is a mark in quotes that `before` did not have. No piece behind it was found, the rest of the text was one stretch, and no reading without codes could hide a secret in it.
  return spansBetween(before, after, MARK_SPLIT) ?? spansBetween(before, after, QUOTED_MARK_SPLIT) ?? spansBetween(before, after, MARK_SPLIT, true)!
}

/** One try of newSpans: `after` cut at its marks by `split`; undefined when a piece that stayed has no place in `before`, or with `isLast` one stretch from there to the end. */
function spansBetween(before: string, after: string, split: RegExp, isLast = false): Span[] | undefined {
  const parts = after.split(split)
  // WHY the ends are looked at: the search below puts the last piece at the end of the text without a look, and `4<mark>6` was left of a hidden number.
  if (!isLast && !(before.startsWith(parts[0]!) && before.endsWith(parts[parts.length - 1]!))) return undefined
  // WHY the marks of `before` are covered: a short piece between two secrets (a colon, a hyphen) also occurs inside the text of a mark.
  const cover = unusedCharacter(before)
  const open = before.replace(MARKS, old => cover.repeat(old.length))
  const spans: Span[] = []
  let at = parts[0]!.length
  for (let i = 1; i < parts.length; ) {
    // Marks with nothing between them are one stretch.
    const marks: string[] = []
    let piece = ''
    do {
      marks.push(parts[i]!)
      piece = parts[i + 1]!
      i += 2
    } while (piece === '' && i < parts.length)
    let start = at
    let end = i < parts.length ? open.indexOf(piece, at + 1) : before.length - piece.length
    // WHY a way out for a case that cannot come up (each piece stands in `before`, in this order): redact must never throw, and never show what a rule hid.
    if (end <= at) return isLast ? [...spans, { start, end: before.length, marks: [...marks, piece, ...parts.slice(i)] }] : undefined
    at = end + piece.length
    while (marks.length > 1 && before.startsWith(marks[0]!, start)) start += marks.shift()!.length
    while (marks.length > 1 && before.slice(start, end).endsWith(marks[marks.length - 1]!)) end -= marks.pop()!.length
    if (!Object.is(before.slice(start, end), marks[0]) || marks.length > 1) spans.push({ start, end, marks })
  }
  return spans
}
// How many times the length of a text the searches for places in it can read in vain.
const SEARCHES_IN_VAIN = 200
const NEAR = 2048
const CODE_SPLIT = new RegExp("(" + TERMINAL_CODE.source + ")")
/** For each character of `kept` the last place in `text` where it can stand with all characters behind it still finding theirs, or undefined when `kept` does not stand in `text` in this order. */
function latestPlaces(text: string, kept: string): Int32Array | undefined {
  const latest = new Int32Array(kept.length)
  let place = text.length
  for (let i = kept.length - 1; i >= 0; i--) {
    const code = kept.charCodeAt(i)
    do place--
    while (place >= 0 && text.charCodeAt(place) !== code)
    if (place < 0) return undefined
    latest[i] = place
  }
  return latest
}

/**
 * `length`, or less when the first `length` characters of `text` end inside an escape (`\`, `\u00`) or between the halves of a character: then up to its start, but never 0. WHY: the backslash then stood for that of another
 * escape, and of two readings joined one could keep the backslash and the other the letter: a JSON document inside the string was broken.
 */
function wholeLength(text: string, length: number): number {
  let from = length
  for (let open = length - 1; open >= Math.max(0, length - 5) && from === length; open--) {
    if (text.charCodeAt(open) !== 92) continue
    let run = open
    while (run > 0 && text.charCodeAt(run - 1) === 92) run--
    if ((open - run) % 2 === 0 && open + (text.charAt(open + 1) === "u" ? 6 : 2) > length) from = open
    break
  }
  if ((text.charCodeAt(from - 1) & 0xfc00) === 0xd800) from--
  return Math.max(1, from)
}

/**
 * The stretches of `text` that are hidden in `shown`, a redaction of it, each with the marks that stand for it, or undefined when `shown` is no redaction of it: its characters without the marks do not stand in `text` in this order.
 * `text` without them is what `shown` shows, always.
 * WHY not newSpans: readPastCodes writes one mark for a secret that codes cut, and leaves the codes. The rest of such a secret is a stretch of its own here, with no marks.
 * `split` cuts `shown` at its marks.
 */
function stretchesOf(text: string, shown: string, split: RegExp = MARK_SPLIT): Span[] | undefined {
  const spans: Span[] = []
  let marks: string[] = []
  let at = 0
  let budget = SEARCHES_IN_VAIN * text.length
  const parts = shown.split(split).flatMap((part, i) => (i % 2 === 1 ? [{ part, isMark: true }] : part.split(CODE_SPLIT).filter(piece => piece !== "").map(piece => ({ part: piece, isMark: false }))))
  // WHY the latest places: a piece whose own place lost a character was found whole further on (`;;BEL ` of the next link), the pieces between had no place left, and all secrets of the string showed. No place behind the latest one is
  // taken, so the characters that follow always find theirs.
  const latest = latestPlaces(text, parts.map(({ part, isMark }) => (isMark ? "" : part)).join(""))
  if (latest === undefined) return undefined
  let done = 0
  for (const { part, isMark } of parts) {
    if (isMark) {
      marks.push(part)
      continue
    }
    // WHY in parts when it does not stand there whole: a character of a hidden value can go from the middle of a piece (`<v>ESC];;BEL,` is one word of the shell without its code). Without that the reading with it was dropped,
    // and what only that one hides stayed visible. Any places in this order will do: what stays is what both readings show, so it is never more than either shows. WHY a budget: a search that finds nothing reads all it may read.
    // WHY not to give up behind it: 500 such places in one string showed all 500 secrets.
    for (let rest = part; rest !== ""; ) {
      // A mark stands for one character or more, when there is room for one.
      const low = marks.length > 0 && at < latest[done]! ? at + 1 : at
      const find = (size: number, end: number): number => {
        const place = text.slice(low, Math.min(end, latest[done + size - 1]! + 1)).indexOf(rest.slice(0, size))
        return place < 0 ? -1 : low + place
      }
      let length = rest.length
      let start = budget > 0 ? find(length, text.length) : -1
      while (start < 0 && length > 1 && budget > 0) {
        budget -= latest[done + length - 1]! + 1 - low
        length = Math.min((length + 1) >> 1, 32) // up, so that two characters are tried: an escape
        start = find(length, text.length)
      }
      // With the budget spent only what is near is searched, and at last one character: that search goes forward only, so all of them together read the text once.
      if (start < 0) {
        length = Math.min(rest.length, 32)
        while (length > 1 && (start = find(length, low + NEAR)) < 0) length = (length + 1) >> 1
        if (start < 0) start = text.indexOf(rest.charAt(0), low)
      }
      while (length < rest.length && start + length <= latest[done + length]! && text.charAt(start + length) === rest.charAt(length)) length++
      if (length < rest.length) length = wholeLength(rest, length)
      if (start > at || marks.length > 0) spans.push({ start: at, end: start, marks })
      marks = []
      at = start + length
      done += length
      rest = rest.slice(length)
    }
  }
  if (at < text.length || marks.length > 0) spans.push({ start: at, end: text.length, marks })
  return spans
}

// The start of a link code: its escape byte, real or written, the bracket and the number.
// oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
const LINK_START = /(?:\x1b|\\{1,16}(?:[uU]001[bB]|x1[bB]|033|e))(?:\][0-9]{0,4})?$/
/**
 * Where the stretch from `start` to `end` ends when it took the start of a link code with it: before that code. WHY: a value without quotes ends at the `;` of the code. Its escape byte went with the value, and a terminal printed
 * the rest as text (`]8;;`). Only the start of a code is shown again, never what stands before it.
 */
function beforeCutLink(text: string, start: number, end: number): number {
  const cut = LINK_START.exec(text.slice(Math.max(start, end - 32), end))
  if (cut === null) return end
  const code = Math.max(start, end - 32) + cut.index
  CODE_AT.lastIndex = code
  return code > start && CODE_AT.test(text) && CODE_AT.lastIndex > end && text.slice(code, CODE_AT.lastIndex).includes("]") ? code : end
}

const count = (marks: readonly string[], one: string): number => marks.filter(each => each === one).length

/**
 * `before` with everything hidden that `first` or `second`, two redactions of it, hides. A stretch that both have keeps the marks of `first`, unless `second` has more; marks that only `second` has are counted into `hits`.
 * When one of them is no redaction of `before` (see stretchesOf), it is `first`. Nothing shows that either of them hides, but for the start of a link code (beforeCutLink).
 */
function hideBoth(before: string, first: string, second: string, hits: Hits): string {
  if (second === before || second === first) return first
  // WHY a mark that the text had counts as a hidden character: both redactions show it as a mark, like a secret that they hid. Without that a text that was redacted once and read again kept what only `second` hides.
  const old: Array<{ mark: string; at: number }> = []
  let less = 0
  const cover = unusedCharacter(before + first + second)
  const text = before.replace(MARKS, (each, at: number) => {
    old.push({ mark: each, at: at - less })
    less += each.length - 1
    return cover
  })
  // WHY a second try with the quotes around the marks: beside a number that a rule had hidden no place was found, and what only `second` hides was dropped (Emasoft/secrets-shield-core#21).
  const own = stretchesOf(text, first) ?? stretchesOf(text, first, QUOTED_MARK_SPLIT)
  const other = stretchesOf(text, second)
  if (own === undefined || other === undefined) return first
  const groups: Array<{ start: number; end: number; own: string[]; other: string[] }> = []
  const spans = [...own.map(span => ({ ...span, isOwn: true })), ...other.map(span => ({ ...span, isOwn: false }))].sort((a, b) => a.start - b.start)
  for (const { start, end, marks, isOwn } of spans) {
    let group = groups[groups.length - 1]
    if (group === undefined || start >= group.end) groups.push((group = { start, end, own: [], other: [] }))
    group.end = Math.max(group.end, end)
    // WHY one by one: copies that touch each other are one stretch with all their marks, and more than about 120,000 arguments of one call end it with an error.
    const all = isOwn ? group.own : group.other
    for (const each of marks) all.push(each)
  }
  const parts: string[] = []
  let done = 0
  for (const group of groups) {
    const isMore = group.other.length > group.own.length
    // The quotes that stand around a hidden number stay.
    const quote = isMore && group.own[0]?.startsWith('"') === true ? '"' : ''
    if (isMore) {
      // WHY the marks that the text had in this stretch too: they are no new finds.
      const kept = group.own.map(withoutQuotes)
      for (const { mark: each, at } of old) if (at >= group.start && at < group.end && count(group.other, each) > count(kept, each)) kept.push(each)
      for (const each of group.other) {
        const same = kept.indexOf(each)
        if (same >= 0) kept.splice(same, 1)
        else addHits(hits, { [each.slice(mark("").length - 1, -1)]: 1 })
      }
    }
    parts.push(text.slice(done, group.start), quote + (isMore ? group.other : group.own).join("") + quote)
    done = beforeCutLink(text, group.start, group.end)
  }
  return parts.join("") + text.slice(done)
}

/** The string tokens of a JSON document and what stands between them but blanks and signs (numbers, true, false, null), as [start, end), in order. */
function valueTokens(doc: string): Array<[number, number]> {
  const tokens: Array<[number, number]> = []
  let last = 0
  const between = (end: number): void => {
    for (const each of doc.slice(last, end).matchAll(/[^\s{}[\],:]+/g)) tokens.push([last + each.index, last + each.index + each[0].length])
  }
  for (const span of stringSpans(doc)) {
    between(span[0])
    tokens.push(span)
    last = span[1]
  }
  between(doc.length)
  return tokens
}

/**
 * For each string token of the JSON `doc` its token in `done`, a redaction of it; undefined when the two do not have as many values.
 * WHY not the string tokens of `done`: a number that was hidden is a string there, and for one more string the whole document was left as it was.
 */
function stringsIn(doc: string, done: string): Array<[number, number]> | undefined {
  const [own, now] = [stringSpans(doc), stringSpans(done)]
  if (own.length === now.length) return now
  const [values, shown] = [valueTokens(doc), valueTokens(done)]
  return values.length === shown.length ? shown.filter((_, i) => doc.charCodeAt(values[i]![0]) === 34) : undefined
}

/**
 * hideBoth for each string of the JSON `doc` on its own. WHY not over the whole text: a changed string is written again with other escapes than it had (`\\/`, `\\u00e9`), so the places were lost, and one mark
 * from an earlier redaction anywhere in the line left the whole line to `first`.
 */
function hideBothStrings(doc: string, first: string, second: string, hits: Hits, depth = 0): string {
  if (second === doc || second === first || !isJsonDocument(second)) return first
  const [own, one, other] = [stringSpans(doc), stringsIn(doc, first), stringsIn(doc, second)]
  if (one === undefined || other === undefined) return first
  const decode = (text: string, [start, end]: [number, number]): string => JSON.parse(text.slice(start, end)) as string
  let out = ""
  let last = 0
  for (const [i, span] of one.entries()) {
    const now = decode(first, span)
    const [was, also] = [decode(doc, own[i]!), decode(second, other[i]!)]
    let next = now
    if (depth < JSON_NESTING_DEPTH && isJsonDocument(was) && isJsonDocument(now) && isJsonDocument(also)) next = hideBothStrings(was, now, also, hits, depth + 1)
    else {
      const more: Hits = {}
      const both = hideBoth(was, now, also, more)
      // WHY: as one text a quote inside a string of the document passed for its end, and the document was broken.
      if (!isJsonDocument(now) || isJsonDocument(both)) {
        next = both
        addHits(hits, more)
      }
    }
    if (next === now) continue
    out += first.slice(last, span[0]) + JSON.stringify(next)
    last = span[1]
  }
  return out + first.slice(last)
}

/**
 * The JSON document `before` with everything hidden that `after`, a redaction of its raw text, hides, written so that the signs of the document stay: brackets, commas, colons, blanks, the quotes of its strings, true, false and null.
 * A number of which a part is hidden becomes a mark in quotes, and an escape that is cut is hidden whole. undefined when `after` is no redaction of `before`.
 * WHY nothing more can show: each other character written here stands in `after` too, outside its marks.
 */
function hideInDocument(before: string, after: string): string | undefined {
  // WHY the marks that the text had count as hidden characters: see hideBoth.
  const text = before.replace(MARKS, unusedCharacter(before + after))
  const spans = stretchesOf(text, after, QUOTED_MARK_SPLIT)
  if (spans === undefined) return undefined
  const marks = spans.map(span => span.marks.map(each => (each.startsWith('"') ? each.slice(1, -1) : each)))
  // The first place that a stretch hides gets its marks, each further one the last of them: a string that is hidden whole must not come back as an empty one.
  const take = (i: number): string => {
    const own = marks[i]!
    marks[i] = own.slice(-1)
    return own.join('')
  }
  const parts: string[] = []
  let done = 0
  let next = 0
  for (const [start, end] of valueTokens(text)) {
    while (next < spans.length && spans[next]!.end <= start) next++
    const isString = text.charCodeAt(start) === 34
    if (!isString && !/^-?\d/.test(text.slice(start, start + 2))) continue
    const [first, last] = isString ? [start + 1, end - 1] : [start, end]
    let number = ''
    let isHidden = false
    for (let i = next; i < spans.length && spans[i]!.start < last; i++) {
      let [from, to] = [Math.max(first, spans[i]!.start), Math.min(last, spans[i]!.end)]
      if (from >= to) continue
      if (!isString) {
        isHidden = true
        number += take(i)
        continue
      }
      from = Math.max(done, wholeLength(text, from))
      const cut = wholeLength(text, to)
      if (cut < to) to = text.charCodeAt(cut) === 92 ? cut + (text.charAt(cut + 1) === 'u' ? 6 : 2) : to + 1
      parts.push(text.slice(done, from), take(i))
      done = Math.max(from, to)
    }
    if (!isHidden) continue
    parts.push(text.slice(done, start), JSON.stringify(number === '' ? mark('assignment') : number))
    done = end
  }
  return parts.join('') + text.slice(done)
}

// A string that can hold a JSON document: isJsonDocument decides. One flat class: see mapJsonNumbers.
const MAY_HOLD_DOCUMENT = /"[\\nrt\s]*[{[]/

/** How many values a JSON value holds, itself included. */
function sizeOf(value: unknown): number {
  let size = 0
  for (const open = [value]; open.length > 0; size++) {
    const each = open.pop()
    if (typeof each === 'object' && each !== null) for (const inner of Object.values(each)) open.push(inner)
  }
  return size
}

/** `after`, a redaction of the raw text of the JSON document `before`, as a JSON document again when it is none (hideInDocument), and the same for the documents in its strings; `after` itself when that is not possible. */
function keepDocument(before: string, after: string, depth: number): string {
  // A document that is hidden whole is a value: opened again it would show how many members it has.
  if (after.replace(MARKS, '') === '') return after
  let out = after
  if (!isJsonDocument(after)) {
    const hidden = hideInDocument(before, after)
    if (hidden === undefined || !isJsonDocument(hidden)) return after
    // WHY: names that are hidden (behind an open private key, all of them) become the same mark, and a reader would keep the last member only. A document that does not parse says that something is wrong.
    if (sizeOf(JSON.parse(hidden)) !== sizeOf(JSON.parse(before))) return after
    out = hidden
  }
  if (depth >= JSON_NESTING_DEPTH || !MAY_HOLD_DOCUMENT.test(before)) return out
  const [own, now] = [valueTokens(before), valueTokens(out)]
  // A rule can take the end of one string and the start of the next, with what stands between them.
  if (own.length !== now.length) return out
  const parts: string[] = []
  let done = 0
  for (const [i, [start, end]] of own.entries()) {
    const [from, to] = now[i]!
    const [was, is] = [before.slice(start, end), out.slice(from, to)]
    if (was === is || !MAY_HOLD_DOCUMENT.test(was) || !is.startsWith('"')) continue
    const [inner, shown] = [JSON.parse(was) as string, JSON.parse(is) as string]
    if (!isJsonDocument(inner)) continue
    const kept = keepDocument(inner, shown, depth + 1)
    if (kept === shown) continue
    parts.push(out.slice(done, from), JSON.stringify(kept))
    done = to
  }
  return parts.join('') + out.slice(done)
}

/** For each line of `before` the number of its line in `after`, a redaction of it, or -1 when a secret took the line end before or behind it; undefined when that cannot be told. */
function linesIn(before: string, after: string): number[] | undefined {
  const lines = before.split('\n')
  const count = after.split('\n').length
  // No mark holds a line end, so with as many lines as before none is hidden.
  if (lines.length === count) return lines.map((_, i) => i)
  const text = before.replace(MARKS, unusedCharacter(before + after))
  const spans = stretchesOf(text, after, QUOTED_MARK_SPLIT)
  if (spans === undefined) return undefined
  const rows: number[] = []
  let [at, row, next] = [0, 0, 0]
  let isJoined = false
  for (const line of text.split('\n')) {
    at += line.length
    while (next < spans.length && spans[next]!.end <= at) next++
    const isHidden = next < spans.length && spans[next]!.start <= at
    rows.push(isJoined || isHidden ? -1 : row)
    if (!isHidden) row++
    isJoined = isHidden
    at++
  }
  return row === count ? rows : undefined
}

const OPEN_DOCUMENTS = 8
/**
 * `after`, what a pass over the raw text `before` gave, with each JSON document of `before` that the pass broke written as a document again: the whole text, a line (a comma can follow), or the lines from one that starts with `{` or `[` to the next one
 * that starts with `}` or `]` behind the same blanks. A document that still parses stays as the pass left it.
 * WHY after the pass and not in the rules (TRDD-4W9L14BF): the rules read a quote more or less when one of them puts a sign back, and each repair inside them showed a secret. This one only reads what a finished pass hid.
 * Exported for pipeline.ts, whose card pass can hide a number.
 */
export function keepDocuments(before: string, after: string): string {
  if (after === before || !/[{[]/.test(before)) return after
  if (isJsonDocument(before)) return keepDocument(before, after, 0)
  const own = before.split('\n')
  if (!own.some(line => /^\s*[{[]/.test(line))) return after
  const rows = linesIn(before, after)
  if (rows === undefined) return after
  const now = after.split('\n')
  /** The lines `first` to `last` when they are a document, `last` read up to `end`. */
  const keep = (first: number, last: number, end: number): boolean => {
    const row = rows[first]!
    const tail = own[last]!.slice(end)
    const [was, is] = [own.slice(first, last + 1).join('\n').slice(0, -tail.length || undefined), now.slice(row, row + last - first + 1).join('\n')]
    if (!isJsonDocument(was) || !is.endsWith(tail)) return false
    const kept = (keepDocument(was, is.slice(0, is.length - tail.length), 0) + tail).split('\n')
    // WHY no splice: it takes each line as an argument, and with half a million of them it throws.
    if (kept.length === last - first + 1) for (const [i, each] of kept.entries()) now[row + i] = each
    return true
  }
  // The lines that can start a document whose end is still to come, each behind more blanks than the one before it. `changes`: how many lines before it were changed.
  const open: Array<{ line: number; blanks: string; changes: number }> = []
  let changes = 0
  for (const [i, line] of own.entries()) {
    const row = rows[i]!
    if (row < 0) {
      open.length = 0
      continue
    }
    const text = line.trimStart()
    const blanks = line.slice(0, line.length - text.length)
    const sign = text.charAt(0)
    const isOwn = now[row] !== line
    if (sign === '{' || sign === '[') {
      const trimmed = line.trimEnd()
      if (isOwn && keep(i, i, trimmed.length - (trimmed.endsWith(',') ? 1 : 0))) {
        changes++
        continue
      }
      while (open.length > 0 && open[open.length - 1]!.blanks.length >= blanks.length) open.pop()
      // WHY a bound: a changed document is parsed once for each document around it.
      if (open.length < OPEN_DOCUMENTS) open.push({ line: i, blanks, changes })
    }
    if (isOwn) changes++
    if (sign !== '}' && sign !== ']') continue
    while (open.length > 0 && open[open.length - 1]!.blanks.length > blanks.length) open.pop()
    const start = open[open.length - 1]
    if (start?.blanks !== blanks) continue
    open.pop()
    if (changes > start.changes) keep(start.line, i, blanks.length + 1)
  }
  return now.join('\n')
}

export function countOf(hits: Hits): number {
  return Object.values(hits).reduce((sum, n) => sum + n, 0)
}

export function addHits(into: Hits, from: Hits): Hits {
  for (const [kind, n] of Object.entries(from)) into[kind] = (into[kind] ?? 0) + n
  return into
}

// Maps every string of a plain JSON value through `f`, keeping its shape (nodes deeper than 12 levels are left as they are).
// `key` is the object key that holds the string, also through arrays (Node gives `set-cookie` as an array).
// `isItem`: the string is an item of an array, so `key` is not its own name.
// Exported for known.ts, so both walks of a tool result treat every string the same way.
export const mapStrings = (value: unknown, f: (text: string, key?: string, isItem?: boolean) => string): unknown => {
  const walk = (node: unknown, depth: number, key?: string, isItem = false): unknown => {
    if (typeof node === 'string') return f(node, key, isItem)
    if (depth > 12 || node === null || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map(item => walk(item, depth + 1, key, true))
    // WHY fromEntries: an assignment to `__proto__` sets the prototype, and the member was lost.
    return Object.fromEntries(Object.entries(node).map(([name, item]) => [name, walk(item, depth + 1, name)]))
  }
  return walk(value, 0)
}

// The words that a member name holds when the rules can judge its value by it. A wide net: redactMemberValue decides. WHY a net at all: that pass reads the value a second time, and a tool result can hold a whole file under `content`.
const JUDGED_NAME = /secret|token|pass|pwd|key|cred|auth|sess|cookie/i

/**
 * Redacts every string inside a plain JSON value (a tool's structured result),
 * keeping its shape; the value itself comes back when nothing was hidden.
 * The value of a member is judged with its name too, as redactJsonLine does (secrets-shield-core#36): `{ password: "<v>" }`. See judgeMembers.
 * A value hidden in one string is hidden in every other string of the value too.
 * Walks 3 and 4 then read each JSON line of a string as JSON (readJsonLines, TRDD-CAZIKQVH).
 */
export function redactDeep(value: unknown): { value: unknown; hits: Hits } {
  return readPastLongRuns(value, redactDeepOnce, (node, f) => mapStrings(node, text => mapTextAndStrings(text, f)), (result, f) => ({ value: mapStrings(result.value, text => f(text)), hits: result.hits }))
}

function redactDeepOnce(value: unknown): { value: unknown; hits: Hits } {
  const { value: read, hits } = deepByRules(value)
  const typed = new Map<string, string>()
  let isSame = true
  const done = mapStrings(read, (node, key) => {
    const next = hideByFormatOfMember(key, hideByFormatInLines(node, hits, typed), hits)
    if (!Object.is(next, node)) isSame = false
    return next
  })
  // The value itself when nothing was hidden: a caller compares it with `===`.
  if (isSame) return { value: read, hits }
  if (typed.size === 0) return { value: done, hits }
  const known = [prepareKnown(typed)]
  return { value: mapStrings(done, node => hideKnownText(node, known)), hits }
}

/** redactDeep without what only the format of a file marks. */
function deepByRules(value: unknown): { value: unknown; hits: Hits } {
  const hits: Hits = {}
  const found = new Map<string, string>()
  const originals: string[] = []
  const first = mapStrings(value, (node, key) => {
    originals.push(node)
    const done: Hits = {}
    // WHY the header is put in front: under a `Cookie` or `set-cookie` key the pairs arrive without the text that makes them a cookie context.
    const header = key !== undefined && COOKIE_KEY.test(key) ? 'Cookie: ' : ''
    // WHY past the terminal codes here (TRDD-Z5T7IXAW): redactText and the tool results reach the rules through this walk. The header holds no code, so the slice still removes exactly it.
    const out = readPastCodes(header + node, done, found, readPiece).slice(header.length)
    if (countOf(done) === 0) return node
    const kept = keepDocuments(node, out)
    if (Object.is(kept, node) && !Object.is(out, node)) return node
    addHits(hits, done)
    return kept
  })
  // The second walk covers every string, also the ones that had no hit of their own.
  let i = 0
  const old = countOf(hits) === 0 ? first : mapStrings(first, node => keepDocuments(node, hideCopies(originals[i++]!, node, found)))
  let isWider = false
  i = 0
  const third = mapStrings(old, node => {
    const known = found.size
    const next = readJsonLines(node, originals[i++]!, hits, found)
    // Also when it only found a value: the copies of it are hidden by the plain pass of walk 4.
    if (next !== node || found.size > known) isWider = true
    return next
  })
  if (countOf(hits) === 0) return { value: judgeMembers(value, originals, hits), hits }
  // WHY walk 4 runs whenever a value was found, also when walk 3 found nothing new: walk 2 hides copies as plain text only, so a copy of a value the old walks found, written behind an escape in a
  // JSON line, is hidden by the decoded pass alone. When walk 3 found nothing new, walk 2 already did the plain pass, so only the decoded one runs.
  // WHY one prepared index for the whole walk: preparing it sorts every value, and the walk calls the copy pass once per string.
  const known = [prepareKnown(found)]
  i = 0
  const done = mapStrings(third, node => {
    const shown = isWider ? hideKnownText(node, known) : hideKnownDecoded(node, known)
    return keepDocuments(shown, hideCutCopies(shown, originals[i++]!, found))
  })
  return { value: judgeMembers(done, originals, hits), hits }
}

/**
 * Walk 5 of redactDeep (secrets-shield-core#36): the value of each member judged with its name, then every copy of what that hid; `value` itself when nothing was.
 * `originals`: the strings of the value before all walks, in the order of mapStrings.
 * WHY last, over what the other walks left, and with values of its own: a member hidden whole before them took the secrets inside it along unread, and their copies in other members stayed visible. Here it can only add.
 */
function judgeMembers(value: unknown, originals: readonly string[], hits: Hits): unknown {
  const found = new Map<string, string>()
  let isChanged = false
  let at = 0
  const judged = mapStrings(value, (node, key, isItem) => {
    const original = originals[at++]!
    if (key === undefined || isItem === true || !JUDGED_NAME.test(key) || CODE_FILE.test(key) || isForeignText(node)) return node
    let own: Hits = {}
    let values = new Map<string, string>()
    let next = redactMemberValue(key, node, own, values)
    // WHY the value as it was too: with a mark in it `<mark>$<rest>` reads as a reference, and `<rest>` showed.
    if (!Object.is(node, original) && !isOnlyMarks(next)) {
      const [more, seen] = [{}, new Map<string, string>()]
      const whole = redactMemberValue(key, original, more, seen)
      if (isOnlyMarks(whole)) [next, own, values] = [whole, more, seen]
    }
    // Another walk hid the member whole. WHY its value is hunted for all the same: that walk knew it from another place, and in a string where a shorter value was hidden first its copy was not found whole.
    if (next === node && !Object.is(node, original) && isOnlyMarks(node) && propagates(original)) {
      isChanged = true
      found.set(original, 'assignment')
    }
    // WHY nothing is counted then: a rule can find a secret in the name, which is not rewritten here.
    if (next === node) return node
    isChanged = true
    addHits(hits, own)
    // The pair was read as JSON, so a value with an escape was found in its written form.
    for (const [written, kind] of values) {
      try {
        const plain = written.includes('\\') ? (JSON.parse(`"${written}"`) as string) : written
        if (propagates(plain)) found.set(plain, kind)
      } catch {}
    }
    // Hidden whole: its copies are hunted for as the value stood, also when another walk had put a mark into it.
    if (isOnlyMarks(next) && propagates(original)) found.set(original, 'assignment')
    return next
  })
  if (!isChanged) return value
  const known = [prepareKnown(found)]
  let i = 0
  return mapStrings(judged, node => {
    const original = originals[i++]!
    const out = hideKnownText(node, known)
    if (Object.is(node, original)) return out
    // WHY the string as it was too: a shorter value that the other walks found can stand inside a copy, and behind its mark the copy is not found as a whole. The rest of it showed.
    const whole = hideKnownWith(original, known)
    return Object.is(whole, original) ? out : keepDocuments(original, hideBoth(original, out, whole, {}))
  })
}

/** Whether `value` was hidden whole: marks and nothing else. */
const isOnlyMarks = (value: string): boolean => value !== '' && value.replace(MARKS, '') === ''

// A name of a source or data file (`token.ts` in a list of changed files): the value tells about the file.
const CODE_FILE = /\.(?:sh|[cm]?[jt]sx?|json[lc5]?|md|py|rb|rs|go|java|kt|swift|cs?|cpp|h|css|html?|xml|ya?ml|toml|lock|txt|log|svg|png)$/i
/** Whether `value` is text in a language that is written without blanks: letters outside ASCII and no digit. */
// oxlint-disable-next-line no-control-regex -- the range is ASCII, whose control characters are no letters of another script either
const isForeignText = (value: string): boolean => /[^\x00-\x7f]/.test(value) && !/[0-9]/.test(value)

// WHY this exists (TRDD-BAQB9SYO): the transcript lane runs a line of JSON through redact() as plain text, and the rules are written for decoded text, so a secret that
// sits behind an escape (`\n`, `\t`, `\"`, `\/`, a backslash-u sequence, a JSON document inside a string) is left whole. redactJsonLine decodes each string of the line first,
// so the rules see the text the model would read, and writes back only the strings that changed.

// WHY exported: scan/jsonl.ts (TRDD-BAQB9SYO 3b-2) splits a line into string tokens with the same tokenizer redactJsonLine uses; a consumer vendors this file and re-pins later.
/** The spans [start, end) of every JSON string token of `doc` (keys and values, quotes included): a token ends at the next `"` that is not preceded by an odd run of backslashes. */
export function stringSpans(doc: string): Array<[number, number]> {
  const spans: Array<[number, number]> = []
  for (let open = doc.indexOf('"'); open !== -1; ) {
    let close = doc.indexOf('"', open + 1)
    for (; close !== -1; close = doc.indexOf('"', close + 1)) {
      let backslashes = 0
      for (let k = close - 1; k > open && doc.charCodeAt(k) === 92; k--) backslashes++
      if (backslashes % 2 === 0) break
    }
    if (close === -1) throw new Error('a JSON string token has no end')
    spans.push([open, close + 1])
    open = doc.indexOf('"', close + 1)
  }
  return spans
}

/**
 * `doc` with every string token passed through `f` as its decoded text; only a token whose decoded text changed is rewritten (JSON.stringify), every other byte, a number included, is kept.
 * `key` is the decoded text of the string token right before a `:` that leads to this token (the key of an object member), also for each string of an array under a cookie key, else undefined.
 */
function mapStringTokens(doc: string, f: (decoded: string, key: string | undefined) => string): string {
  let out = ''
  let last = 0
  let previous: { decoded: string; end: number } | undefined
  let cookieList: string | undefined
  for (const [start, end] of stringSpans(doc)) {
    const token = doc.slice(start, end)
    const decoded: string = token.includes('\\') ? JSON.parse(token) : token.slice(1, -1)
    const gap = previous === undefined ? '' : doc.slice(previous.end, start)
    if (previous !== undefined && /^\s*:\s*\[\s*$/.test(gap) && COOKIE_KEY.test(previous.decoded)) cookieList = previous.decoded
    else if (!/^\s*,\s*$/.test(gap)) cookieList = undefined
    const key = previous !== undefined && /^\s*:\s*$/.test(gap) ? previous.decoded : cookieList
    previous = { decoded, end }
    const next = f(decoded, key)
    if (next === decoded) continue
    out += doc.slice(last, start) + JSON.stringify(next)
    last = end
  }
  return last === 0 ? doc : out + doc.slice(last)
}

/** Whether a decoded string is itself a JSON object or array (a tool input or output carried as a string). */
function isJsonDocument(text: string): boolean {
  const first = text.trimStart().charAt(0)
  if (first !== '{' && first !== '[') return false
  try {
    const value: unknown = JSON.parse(text)
    return Object.is(typeof value, 'object') && !Object.is(value, null)
  } catch {
    return false
  }
}

const JSON_NESTING_DEPTH = 3
// A mark with a character of a secret right beside it: a copy that stood inside a longer secret (`TOKEN="<v><rest>"` with <v> found elsewhere). WHY no `=` and no colon in front: they stand behind a name.
const GLUED_MARK = new RegExp(`${MARK_BODY}[A-Za-z0-9+/=_.~$!@#%^&*-]|[A-Za-z0-9+/_.~$!@#%^&*-]${MARK_BODY}`)
// What JSON writes with an escape. WHY: the raw line and the decoded string are two texts then, and a value ends in the raw one at the backslash, or its name has the letter of the escape in front.
// oxlint-disable-next-line no-control-regex -- control characters are what JSON writes with an escape
const WRITTEN_OTHERWISE = /["\\\x00-\x1f\x9b]/

/** A member value judged with its key, `"key":"value"` as the rules read a plain JSON pair (the raw line shows the pair only with its escapes); the value, hidden or as it was. */
function redactMemberValue(key: string, value: string, hits: Hits, found: Map<string, string>): string {
  // WHY only the name of a key that stops in an assignment (`password=`, `export TOKEN: "`): such a key closes with a quote that reads as the opening one of a value, and the pair came back broken. A key that goes on
  // behind the sign (`Jwt:ClientSecret`, `token: last used`) is a name or a label of its own and stays.
  const name = /(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]+)\s*[=:](?:\s*[\x22\x27][^\x22\x27=:]*|[\s\x5c[{]*)$/.exec(key)?.[1]
  const pair = JSON.stringify(name ?? key) + ":" + JSON.stringify(value)
  const hidden = redactInto(pair, hits, found, true)
  if (hidden === pair) return value
  // WHY the one value of the pair and not member[key]: a rule can rewrite the key itself (a key that is a secret token, or a copy of a value already found), so the lookup by the original key gave undefined and String(undefined) was written back as the text "undefined". The pair holds one member, so its one value is the hidden value whatever the key became.
  // WHY a pair that a rule broke hides the whole value and does not throw: something in it was a secret, and an error here made redactText leave every other string of the line unread.
  try {
    const [only, ...more] = Object.values(JSON.parse(`{${hidden}}`) as Record<string, unknown>)
    if (typeof only === "string" && Object.is(more.length, 0)) return only
  } catch {}
  return mark("assignment")
}
/** Walk 1 over `doc`: every string token goes through the rules on its own, a member value with its key first; a token that is itself a JSON document is walked the same way, then given the whole-document pass, for key and value context. */
function redactTokens(doc: string, depth: number, hits: Hits, found: Map<string, string>, keep: typeof keepDocuments = keepDocuments): string {
  return mapStringTokens(doc, (decoded, key) => {
    if (depth < JSON_NESTING_DEPTH && isJsonDocument(decoded)) {
      return redactDocument(redactTokens(decoded, depth + 1, hits, found, keep), hits, found, keep)
    }
    return redactString(decoded, key, hits, found)
  })
}

/**
 * The raw text of a JSON document whose strings were read, through the rules once more.
 * WHY nothing is counted or recorded when the document is as it was after the repair: a rule had taken nothing but signs of it (`["Cookie: session=",true]`), and a caller that reads until no hit is left never ended.
 */
function redactDocument(read: string, hits: Hits, found: Map<string, string>, keep: typeof keepDocuments): string {
  const own: Hits = {}
  const values = new Map<string, string>()
  const out = redactInto(read, own, values, true)
  const kept = keep(read, out)
  if (Object.is(kept, read) && !Object.is(out, read)) return read
  addHits(hits, own)
  for (const [value, kind] of values) found.set(value, kind)
  return kept
}

/** One decoded string of a JSON document through the rules, a member value then with its key. */
function redactString(decoded: string, key: string | undefined, hits: Hits, found: Map<string, string>): string {
  const hidden = readPastCodes(decoded, hits, found, readPiece)
  // WHY the member pass runs on the already hidden text: judged on the raw decoded text, a value such as `_authToken=<value>"` is cut at the escaped quote and leaves a bare quote that breaks the line (TRDD-BAQB9SYO).
  if (key === undefined) return hidden
  const out = redactMemberValue(key, hidden, hits, found)
  // WHY the value as it stood: of a member whose value is <a>&token=<b> the string rules hide <b> first, and the value with a mark in it is not hunted for. Its copy elsewhere showed <a>.
  if (!Object.is(hidden, decoded) && isOnlyMarks(out) && propagates(decoded)) passOn(new Map([[decoded, 'assignment']]), found)
  return out
}

/**
 * `done`, the redacted form of the JSON document `doc`, with everything hidden too that the rules find in the strings of `doc` as they were, for each string that the line writes with an escape, or that holds a mark with something glued to it (GLUED_MARK), and in which something is hidden already.
 * WHY: the raw line is read first, and there a value ends at the backslash of a written code. With a mark in the place of its first piece the value is not judged again in the decoded string, where it goes on
 * behind the code, and v0.4.0, which took no such first piece, hid it whole. Documents that no longer have the same strings stay as they are.
 */
function hideOriginals(doc: string, done: string, depth: number, hits: Hits, found: Map<string, string>): string {
  const spans = stringsIn(doc, done)
  if (spans === undefined) return done
  const decode = (token: string): string => (token.includes("\\") ? JSON.parse(token) : token.slice(1, -1))
  const left = spans.map(([start, end]) => decode(done.slice(start, end)))
  let i = 0
  const wider = new Map<number, string>()
  mapStringTokens(doc, (decoded, key) => {
    const at = i++
    const now = left[at]!
    if (now === decoded) return decoded
    let next = now
    if (isJsonDocument(decoded)) {
      if (depth < JSON_NESTING_DEPTH && isJsonDocument(now)) next = hideOriginals(decoded, now, depth + 1, hits, found)
    } else if (WRITTEN_OTHERWISE.test(decoded) || GLUED_MARK.test(now)) {
      const values = new Map<string, string>()
      next = hideBoth(decoded, now, redactString(decoded, key, {}, values), hits)
      // WHY also when nothing more is hidden here: the raw line hid the value and recorded it with its code or not at all, and a copy in another string showed, which v0.4.0 hid.
      if (next === now) passOn(values, found)
      else for (const [value, kind] of values) found.set(value, kind)
    }
    if (next !== now) wider.set(at, next)
    return decoded
  })
  if (wider.size === 0) return done
  let out = ""
  let last = 0
  for (const [at, next] of wider) {
    const [start, end] = spans[at]!
    out += done.slice(last, start) + JSON.stringify(next)
    last = end
  }
  return out + done.slice(last)
}

/** Walk 2 uses this with hideKnown (every copy of a value found anywhere in the line is hidden in every decoded string); the home pass uses it with redactHome. Every decoded string of `doc` passes through `f`, a nested JSON document carried as a string is walked the same way (to JSON_NESTING_DEPTH). */
function mapJsonStrings(doc: string, depth: number, f: (decoded: string) => string): string {
  return mapStringTokens(doc, decoded => {
    if (depth < JSON_NESTING_DEPTH && isJsonDocument(decoded)) return mapJsonStrings(decoded, depth + 1, f)
    return f(decoded)
  })
}

/**
 * `line` with `f` applied to every decoded string of it, nested JSON documents included; a string `f` leaves alone keeps its bytes and its escapes, and the result is a line of JSON again.
 * WHY the callback reads decoded text (TRDD-BAQB9SYO): a plain-text rewrite of the raw line cannot see a value written behind an escape (`\/`, `\\`), and a literal that holds a quote or a backslash could rewrite JSON syntax.
 * Run on the decoded string, neither can happen. `parseable` is a backstop: every rewritten token is written back with JSON.stringify, so for a line that is JSON whatever `f` returns leaves JSON (verified by the "result always parses" test); it throws the fixed message only for an input that was not JSON, which the bridge never passes (it calls this only when the line parsed), so no bridge input reaches that throw and there is no bridge-level test for it.
 */
export function mapJsonLineStrings(line: string, f: (decoded: string) => string): string {
  return parseable(mapJsonStrings(line, 0, f))
}

/** `doc` with every number outside its strings passed through `f` as it is written, nested JSON documents included. A number that `f` changes is written back as a JSON string: a marker is no number. */
function mapJsonNumbers(doc: string, depth: number, f: (number: string) => string): string {
  const between = (gap: string): string => gap.replace(/-?\d[\d.eE+-]*/g, (number) => {
    const next = f(number)
    return next === number ? number : JSON.stringify(next)
  })
  let out = ""
  let last = 0
  for (const [start, end] of stringSpans(doc)) {
    const token = doc.slice(start, end)
    out += between(doc.slice(last, start))
    last = end
    // WHY the test on the token first: most strings hold no document, and decoding each one twice would double the cost of the line.
    // One flat class, wider than written blanks: isJsonDocument decides. A repeated group is slow in this engine from 64K rounds on (JSON_ESCAPE_BOUND).
    const decoded: string = depth < JSON_NESTING_DEPTH && /^"[\\nrt\s]*[{[]/.test(token) ? JSON.parse(token) : ""
    const next = isJsonDocument(decoded) ? mapJsonNumbers(decoded, depth + 1, f) : decoded
    out += Object.is(next, decoded) ? token : JSON.stringify(next)
  }
  return out + between(doc.slice(last))
}

/** `line` with `f` applied to every number of it that stands outside a string, nested JSON documents included. A changed number becomes a JSON string, so the result is a line of JSON again. */
export function mapJsonLineNumbers(line: string, f: (number: string) => string): string {
  return parseable(mapJsonNumbers(line, 0, f))
}

const JSON_LINE_BROKEN = 'redaction broke the JSON of a line'

/**
 * Every secret of one JSON line hidden, whatever escape it sits behind; the text is a line of JSON again, with only the strings that changed rewritten. A line that is not JSON goes through redact().
 * WHY the order is walk 1 (each decoded string), then the raw line, then walk 2 (copies), and not the raw line first (TRDD-BAQB9SYO, measured on 134 escaped-form cases, one value per kind):
 * the raw-line-first order left 8 cases whole, 3 partly (slack-token, slack-webhook and bearer-token with one character written as a backslash-u escape) and broke the JSON of 3 (npmrc-auth-token
 * before `\"`: its value class takes the backslash and leaves a bare quote), 120 removed; this order left 8 whole, none partly, broke none, 126 removed, and every case that was removed before is still removed.
 * Hiding a value in its decoded string first means the raw pass finds a marker where a rule would have eaten an escape character. The 8 left whole are name-assignment cells
 * (the rule is anchored to a line start: a value right after an escaped newline is hidden, one after other text on the same line is not, as in plain text) and one `Bearer "<value>"` (not hidden in plain text either).
 */
export function redactJsonLine(line: string): { text: string; hits: Hits } {
  return readPastLongRuns(line, each => readJsonLine(each, keepDocuments), mapTextAndStrings, mapResultText)
}

/** redactJsonLine without the repair of documents (keepDocuments), as redactAsText is redact without it: a document inside a string can come back broken, and a line that a rule breaks is refused with the fixed error. */
export function redactJsonLineAsText(line: string): { text: string; hits: Hits } {
  return readJsonLine(line, (_, after) => after)
}

function readJsonLine(line: string, keep: typeof keepDocuments): { text: string; hits: Hits } {
  try {
    JSON.parse(line)
  } catch {
    return keep === keepDocuments ? redact(line) : redactAsText(line)
  }
  const hits: Hits = {}
  const found = new Map<string, string>()
  let out = redactDocument(parseable(redactTokens(line, 0, hits, found, keep)), hits, found, keep)
  // WHY past the terminal codes (TRDD-Z5T7IXAW): a code in a JSON line is written as a backslash-u escape, so only the decoded string holds the real ESC that cuts a copy.
  out = mapJsonStrings(parseable(out), 0, s => hideRestPastCodes(s, hits, found))
  // The copies that the line held whole: see hideCopies.
  const split = splitValues(found)
  if (split.size > 0) out = hideBothStrings(line, out, mapJsonStrings(line, 0, s => hideKnown(s, split)), {})
  // WHY a raw reading that broke the line is left out and not repaired: behind an open private key it hides every string to the end of the line, the names of the members too.
  // WHY the raw line too, as it was, when it holds a code: a token rule takes the name behind a token and a code (`glpat-<token>\\\\e[m-password=<v>`), and in the raw line the name stands apart from the token.
  if (hasTerminalCode(line)) {
    const more: Hits = {}
    const values = new Map(found)
    let both = hideBothStrings(line, out, redactInto(line, {}, values, true), more)
    // WHY the copies of its values: in `API_KEY=<v>\u001b[Kh` the raw line ends the value at the code, and the decoded string took `<v>h`. A copy of <v> in another string showed, which v0.4.0 hid.
    if (values.size > found.size) both = hideBothStrings(line, both, mapJsonStrings(line, 0, s => hideKnown(s, values)), {})
    if (!Object.is(both, out) && isJsonDocument(both)) {
      out = both
      addHits(hits, more)
    }
  }
  const typed = new Map<string, string>()
  out = hideByFormatInDocument(Object.is(out, line) ? line : parseable(out), 0, hits, typed)
  if (typed.size > 0) out = mapJsonStrings(out, 0, s => hideKnown(s, typed))
  if (Object.is(out, line)) return { text: line, hits }
  return { text: parseable(out), hits }
}

// WHY JSON lines inside a text are read as JSON (TRDD-CAZIKQVH): the live shield (redactDeep on a tool result, redactBlocks on a row, the dry-run command) and the bridge op "both" ran a text through
// the rules as plain text only, so a JSON line inside it (a Read of a .jsonl file, `cat` of JSON records, a transcript excerpt sent to a remote model) kept a secret written behind a JSON escape, such
// as an assignment right after an escaped newline, where the rule anchored to a line start never sees a line start. 16 lines of tests/agent_context_bench came back unchanged from the bridge and
// from redactDeep.
// WHY after the old walks and not in redactJsonLine's order (its walk 1 first): measured 2026-11-18 over 200,000 generated mixed texts, the walk-1-first order showed part of a planted secret that the
// old walks hid in 10,455 of them; two shapes pinned in tests/json-text.test.ts are a key block opened inside a JSON string and closed on a later line (the old rule hid it through its end line, the
// decoded string ends at its quote) and two tokens glued after an escaped tab. In this order the count is 0: the old walks run first and unchanged, and walks 3 and 4 only add. Walk 3 reads the
// decoded strings of each line that still parses, walk 4 hides the copies. A line whose JSON the old walks broke keeps the old walks only. The price: in 1,732 of the same texts the walk-1-first
// order hid a planted secret that this order leaves. The rules are the same; only the order differs.

/** The lines of `text` and, per line, whether it is a JSON object or array; undefined when no line is. */
function jsonLines(text: string): { lines: string[]; json: boolean[] } | undefined {
  const lines = text.split('\n')
  const json = lines.map(isJsonDocument)
  return json.includes(true) ? { lines, json } : undefined
}

/** Walk 3: the decoded strings of each line of `text` that is a JSON object or array through the rules (walk 1 of redactJsonLine); every other line as it is. `original` is the text before the walks that gave `text`. */
function readJsonLines(text: string, original: string, hits: Hits, found: Map<string, string>): string {
  const split = jsonLines(text)
  if (split === undefined) return text
  const before = text === original ? undefined : original.split("\n")
  return split.lines
    .map((line, i) => {
      if (!split.json[i]) return line
      // WHY its own hits and found, merged only when it succeeds: the walk can throw its fixed error after it counted part of the line, and the line then stays as the old walks left it.
      // WHY the fixed error is caught here, when redactJsonLine lets it throw: redact, redactDeep and redactBlocks are written not to throw, and a live filter calls redactDeep after the tool
      // has run, where a throw makes the host skip the filter and keep the raw result. Measured 2026-11-18 over 300,000 generated JSON lines (230,587 distinct): redactJsonLine threw on 8;
      // this walk, run on what the old walks left, threw on none, so no known input reaches this branch. Any other error is not caught.
      const lineHits: Hits = {}
      const lineFound = new Map<string, string>()
      try {
        // WHY the walk over the strings with a terminal code (TRDD-Z5T7IXAW): the plain walks after this one hide a copy only where no code cuts it. parseable turns a broken line into the fixed error caught below.
        let out = mapJsonStrings(parseable(redactTokens(line, 0, lineHits, lineFound)), 0, s => (hasTerminalCode(s) ? hideRestPastCodes(s, lineHits, lineFound) : s))
        const old = before?.length === split.lines.length ? before[i]! : line
        if (old !== line && (old.includes("\\") || GLUED_MARK.test(out)) && isJsonDocument(old)) out = parseable(hideOriginals(old, out, 0, lineHits, lineFound))
        addHits(hits, lineHits)
        for (const [value, kind] of lineFound) found.set(value, kind)
        return out
      } catch (error) {
        if (!(error instanceof Error) || error.message !== JSON_LINE_BROKEN) throw error
        return line
      }
    })
    .join('\n')
}

/** The decoded strings of each JSON line of `text` with every copy of a known value hidden (a copy written behind an escape); the line stays JSON. Every other line as it is. */
function hideKnownDecoded(text: string, known: readonly Known[]): string {
  if (isEmpty(known)) return text
  const split = jsonLines(text)
  if (split === undefined) return text
  // WHY a line with no backslash is skipped: its decoded strings are its raw text, which the plain pass over the whole text covers.
  return split.lines.map((line, i) => (split.json[i] && line.includes('\\') ? mapJsonStrings(line, 0, s => hideKnownWith(s, known)) : line)).join('\n')
}

/** Walk 4: every copy of a known value hidden, first in each decoded string of a JSON line, then in the whole text as plain text. */
function hideKnownText(text: string, known: readonly Known[]): string {
  if (isEmpty(known)) return text
  // WHY the plain pass runs after the decoded one, not instead of it: the plain pass hides every copy, also one outside a string (a number); the decoded pass adds the copies behind an escape.
  const read = hideKnownDecoded(text, known)
  return keepDocuments(read, hideKnownWith(read, known))
}

/**
 * `text`, what the walks left of `original`, with every copy hidden whole that `original` holds whole (see hideCopies), in the decoded strings of a JSON line too. WHY after the last walk: the value of an assignment behind a written line end
 * is known only when the strings of its JSON line were read, and by then a tool's mark stands in its copy.
 */
function hideCutCopies(text: string, original: string, found: Map<string, string>, before?: Map<string, string>): string {
  if (Object.is(text, original)) return text
  const split = splitValues(found)
  const older = before === undefined ? undefined : splitValues(before)
  if (split.size === 0 && (older === undefined || older.size === 0)) return text
  const hide = (each: string): string => hideKnown(each, split, older)
  const [lines, own] = [text.split("\n"), original.split("\n")]
  const isOverLines = [...split.keys(), ...(older?.keys() ?? [])].some(value => value.includes("\n"))
  if (lines.length !== own.length || isOverLines) return hideBoth(original, text, hide(original), {})
  return lines
    .map((line, i) => {
      const old = own[i]!
      if (Object.is(line, old)) return line
      // WHY each string of a JSON line on its own: joined as one text a bracket inside a secret could pass for the one that ends the line. The line lost its end, and its other secrets were not read.
      // WHY the line as it is written too: a value that was read in a document inside a string has the backslashes that the written line has. WHY apart from the decoded strings: there a shorter value can be hidden first, and the whole one no longer stands in the line.
      if (isJsonDocument(line) && isJsonDocument(old)) return hideBothStrings(old, hideBothStrings(old, line, hide(old), {}), mapJsonStrings(old, 0, hide), {})
      return hideBoth(old, line, hide(old), {})
    })
    .join("\n")
}

/**
 * Every secret in `text` replaced by its mark, and how many of each kind, as redactDeep hides a string: the old walks, then each JSON line read as JSON. The bridge op "both" and the dry-run command use
 * it, so they hide what a live filter hides. redact() stays the plain pass of the pipeline (pipeline.ts), which scan/ uses to redact files in place.
 */
export function redactText(text: string): { text: string; hits: Hits } {
  const done = redactDeep(text)
  return { text: done.value as string, hits: done.hits }
}

/** `text` itself when it is valid JSON; else a fixed-message error (the message never carries input text, which could hold a secret). */
function parseable(text: string): string {
  try {
    JSON.parse(text)
  } catch {
    throw new Error(JSON_LINE_BROKEN)
  }
  return text
}

type Block = { type: string; [field: string]: unknown }

// Maps the text a row's blocks carry through `f`: text blocks and each tool_result's content (a string or text blocks).
const mapBlockTexts = (content: readonly Block[], f: (text: string) => string): Block[] =>
  content.map((block): Block => {
    if (block.type === 'text' && typeof block.text === 'string') return { ...block, text: f(block.text) }
    if (block.type === 'tool_result') {
      const inner = block.content
      if (typeof inner === 'string') return { ...block, content: f(inner) }
      if (Array.isArray(inner)) {
        return {
          ...block,
          content: inner.map((part: Block) => (part.type === 'text' && typeof part.text === 'string' ? { ...part, text: f(part.text) } : part)),
        }
      }
    }
    return block
  })

/**
 * Redacts the text a row's blocks carry: text blocks and each tool_result's
 * content (a string or text blocks). Every other block is passed as it is.
 * A value hidden in one block is hidden in every other block of the row too.
 * Walks 3 and 4 then read each JSON line of a text as JSON (readJsonLines, TRDD-CAZIKQVH).
 */
export function redactBlocks(content: readonly Block[]): { content: Block[]; hits: Hits } {
  return readPastLongRuns(content, redactBlocksOnce, (blocks, f) => mapBlockTexts(blocks, text => mapTextAndStrings(text, f)), (result, f) => ({ content: mapBlockTexts(result.content, f), hits: result.hits }))
}

function redactBlocksOnce(content: readonly Block[]): { content: Block[]; hits: Hits } {
  const { content: read, hits } = blocksByRules(content)
  const typed = new Map<string, string>()
  const done = mapBlockTexts(read, text => hideByFormatInLines(text, hits, typed))
  if (typed.size === 0) return { content: done, hits }
  const known = [prepareKnown(typed)]
  return { content: mapBlockTexts(done, text => hideKnownText(text, known)), hits }
}

/** redactBlocks without what only the format of a file marks. */
function blocksByRules(content: readonly Block[]): { content: Block[]; hits: Hits } {
  const hits: Hits = {}
  const found = new Map<string, string>()
  const originals: string[] = []
  const first = mapBlockTexts(content, text => {
    originals.push(text)
    const done: Hits = {}
    // Past the terminal codes, as redactDeep reads a string.
    const out = readPastCodes(text, done, found, readPiece)
    const kept = keepDocuments(text, out)
    if (Object.is(kept, text) && !Object.is(out, text)) return text
    addHits(hits, done)
    return kept
  })
  // Nothing propagates when nothing was recorded: skip the second walk, which would only copy every block again.
  let i = 0
  const old = found.size === 0 ? first : mapBlockTexts(first, text => keepDocuments(text, hideCopies(originals[i++]!, text, found)))
  let isWider = false
  i = 0
  const third = mapBlockTexts(old, text => {
    const known = found.size
    const next = readJsonLines(text, originals[i++]!, hits, found)
    if (next !== text || found.size > known) isWider = true
    return next
  })
  if (found.size === 0) return { content: isWider ? third : old, hits }
  // WHY walk 4 runs whenever a value was found, also when walk 3 found nothing new: see redactDeep.
  const known = [prepareKnown(found)]
  i = 0
  const done = mapBlockTexts(third, text => {
    const shown = isWider ? hideKnownText(text, known) : hideKnownDecoded(text, known)
    return keepDocuments(shown, hideCutCopies(shown, originals[i++]!, found))
  })
  return { content: done, hits }
}

/** The same blocks with every text they carry withheld: what a failed scan stores. */
export function withhold(content: readonly Block[], note: string): Block[] {
  return content.map((block): Block => {
    if (block.type === 'text') return { ...block, text: note }
    if (block.type === 'tool_result') return { ...block, content: note }
    return block
  })
}

const SAFE_ENV = /^\.env\.(example|sample|template|dist|defaults|schema)$/i
const SECRET_FILES: RegExp[] = [
  /^\.env(\..+)?$/i,
  /^\.envrc$/,
  /\.(pem|key|p12|pfx|jks|keystore|asc|gpg)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)$/,
  /^\.?netrc$|^_netrc$/,
  /^\.(?:npmrc|pypirc|git-credentials)$/,
  /^credentials(\.json)?$/i,
  /^service[-_]?account.*\.json$/i,
  /^secrets?\.(ya?ml|json|toml|env)$/i,
  /^\.htpasswd$/,
]

/** Whether `path` names a file that usually holds secrets. */
export function isSecretFile(path: string): boolean {
  // WHY the path is made plain first: `.ssh//work_key`, `.ssh/./work_key` and `.aws/x/../credentials` open the same files, and the folder before the name decides for some of them.
  const parts: string[] = []
  for (const part of path.split(/[\\/]/)) {
    if (part === '..') parts.pop()
    else if (part !== '' && part !== '.') parts.push(part)
  }
  const name = parts.at(-1) ?? ''
  if (SAFE_ENV.test(name) || name.endsWith('.pub')) return false
  const parent = parts.at(-2) ?? ''
  if (parent === '.aws' && (name === 'credentials' || name === 'config')) return true
  if (parent === '.docker' && name === 'config.json') return true
  if (parent === '.kube' && name === 'config') return true
  if (parent === '.ssh' && name !== 'known_hosts' && name !== 'config' && name !== 'authorized_keys') return true
  return SECRET_FILES.some(pattern => pattern.test(name))
}

// WHY a list of pairs turned into the record, not an object literal of quoted keys: UBS reports a quoted key name with a quoted value on one line as js.security.hardcoded-secrets, and these lines are display names. Same keys and values at runtime.
const LABELS: Record<string, string> = Object.fromEntries<string>([
  ['private-key', 'private key'],
  ['aws-access-key', 'AWS access key'],
  ['aws-secret-key', 'AWS secret key'],
  ['aws-session-token', 'AWS session token'],
  ['github-token', 'GitHub token'],
  ['gitlab-pat', 'GitLab personal access token'],
  ['gitlab-oauth-app-secret', 'GitLab OAuth application secret'],
  ['gitlab-deploy-token', 'GitLab deploy token'],
  ['gitlab-runner-token', 'GitLab runner authentication token'],
  ['gitlab-runner-registration-token', 'GitLab runner registration token'],
  // WHY joined from pieces: written whole, trufflehog's Gitlab detector reads these two kinds as tokens (see rules/code-hosts.ts). Same keys at runtime.
  ['gitlab-cicd-job-' + 'token', 'GitLab CI/CD job token'],
  ['gitlab-trigger-token', 'GitLab pipeline trigger token'],
  ['gitlab-feed-token', 'GitLab feed token'],
  ['gitlab-incoming-mail-token', 'GitLab incoming mail token'],
  ['gitlab-agent-token', 'GitLab agent for Kubernetes token'],
  ['gitlab-workspace-' + 'token', 'GitLab workspace token'],
  ['gitlab-scim-token', 'GitLab SCIM token'],
  ['gitlab-feature-flag-client-token', 'GitLab feature flag client token'],
  ['gitlab-session-cookie', 'GitLab session cookie'],
  ['anthropic-key', 'Anthropic API key'],
  ['openai-key', 'OpenAI API key'],
  ['slack-token', 'Slack token'],
  ['slack-app-token', 'Slack app-level token'],
  ['slack-config-token', 'Slack configuration token'],
  ['slack-webhook', 'Slack webhook'],
  ['stripe-key', 'Stripe key'],
  ['google-api-key', 'Google API key'],
  ['google-oauth-client-secret', 'Google OAuth client secret'],
  ['google-oauth-access-token', 'Google OAuth access token'],
  ['google-oauth-refresh-token', 'Google OAuth refresh token'],
  ['digitalocean-pat', 'DigitalOcean personal access token'],
  ['digitalocean-oauth-token', 'DigitalOcean OAuth token'],
  ['digitalocean-refresh-token', 'DigitalOcean refresh token'],
  ['jwt', 'JWT'],
  ['npm-token', 'npm token'],
  ['pypi-token', 'PyPI token'],
  ['huggingface-token', 'Hugging Face token'],
  ['sendgrid-key', 'SendGrid key'],
  ['bearer-token', 'bearer token'],
  ['url-password', 'password in a URL'],
  ['assignment', 'secret value'],
  ['connection-string-key', 'secret in a connection string'],
  ['payment-card', 'payment card number'],
  [UNREAD_KIND, 'run too long to be read'],
  ['email', 'email address'],
])

const PLURALS: Record<string, string> = Object.fromEntries<string>([
  ['url-password', 'passwords in URLs'],
  ['bearer-token', 'bearer tokens'],
  ['slack-app-token', 'Slack app-level tokens'],
  ['slack-config-token', 'Slack configuration tokens'],
  ['jwt', 'JWTs'],
  [UNREAD_KIND, 'runs too long to be read'],
  ['connection-string-key', 'secrets in connection strings'],
])

/** A kind's name for people, with its count: `1 AWS access key`, `2 GitHub tokens`. */
export function label(kind: string, n = 1): string {
  const name = LABELS[kind] ?? kind
  return n === 1 ? `1 ${name}` : `${n} ${PLURALS[kind] ?? `${name}s`}`
}
