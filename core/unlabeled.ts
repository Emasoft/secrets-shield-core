// Opt-in: hides long random-looking tokens that have no name and no known prefix (TRDD-J6ONINF8, secrets-shield-core#7 request 4; approved by the owner on 2026-12-22, off by default).
// WHY opt-in: such a token cannot be told from a checksum or a content hash, so this set also hides those; only a git object id is recognised, by its context (git-hash.ts). A consumer turns it on when a false hit costs less than a leak.
// WHY it is not in redact(): every consumer that does not ask for it must get the same output as before.
// The three tests are the ones the issue asks for. Each scan is one character class, so the cost is linear.

import { isGitHash } from "./git-hash.ts"
import { readPastLongRuns } from "./long-runs.ts"
import { SHIELD_MARKER } from "./marker.ts"
import { mark, MARK_BODY, type Hits } from "./patterns.ts"

export const UNLABELED_KIND = "unlabeled-token"

// A token is a run between whitespace, quotes and the separators the issue lists; the backslash is one too, so an escape of serialized text ends it.
const TOKEN = /[^\s\x22\x27\x60\x5c=:,;|&()<>{}[\]]+/g
const MARKERS = new RegExp(`${SHIELD_MARKER}|${MARK_BODY}`, "g")
/** Whether `segment` is a word of a path: letters in which each capital starts a word of two letters or more, and at most two digits behind them. */
const isPathWord = (segment: string): boolean => /^[A-Za-z]*[0-9]{0,2}$/.test(segment) && !/[A-Z](?![a-z])/.test(segment)

/** Whether `token` is long and random-looking: 32 or more hex digits; 24 or more base64 characters of all three kinds that do not read as a path; or 32 or more lowercase letters and digits with a digit. */
export function looksUnlabeledSecret(token: string): boolean {
  if (token.length < 24 || /^[/.~-]/.test(token)) return false
  if (/^[0-9a-fA-F]{32,}$/.test(token)) return true
  if (/^[a-z0-9]{32,}$/.test(token)) return /\d/.test(token)
  if (!/^[A-Za-z0-9+/]{24,}$/.test(token) || !/[A-Z]/.test(token) || !/[a-z]/.test(token) || !/\d/.test(token)) return false
  return !token.split("/").every(isPathWord)
}

/** `text` with every unlabeled long token replaced by its mark, except a git object id that its context confirms (git-hash.ts). Run it after redact(): it keeps the marks already there and catches only what the named rules left. */
export function redactUnlabeled(text: string): { text: string; hits: Hits } {
  return readPastLongRuns(text, redactUnlabeledOnce, (each, f) => f(each), (result, f) => ({ text: f(result.text), hits: result.hits }))
}

function redactUnlabeledOnce(text: string): { text: string; hits: Hits } {
  const hits: Hits = {}
  const hide = (piece: string): string => piece.replace(TOKEN, (token, offset: number) => {
    if (!looksUnlabeledSecret(token) || isGitHash(token, piece.slice(Math.max(0, offset - 200), offset))) return token
    hits[UNLABELED_KIND] = (hits[UNLABELED_KIND] ?? 0) + 1
    return mark(UNLABELED_KIND)
  })
  // WHY the markers are copied and never searched: the id of a vault marker is what a restore looks for.
  let out = ""
  let at = 0
  for (const marker of text.matchAll(MARKERS)) {
    out += hide(text.slice(at, marker.index)) + marker[0]
    at = marker.index + marker[0].length
  }
  return { text: out + hide(text.slice(at)), hits }
}
