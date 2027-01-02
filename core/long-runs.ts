// A second try for a text that the pattern engine of Node gives up on (secrets-shield-core#111, TRDD-W25HDWQ9).
// WHY: that engine keeps one step back for each character that a repeated character class takes. Behind the name of a secret or the first letters of a key, one unbroken run of about 6 million characters fills that memory, the pattern
// throws a RangeError, and nothing of the whole text was hidden. Measured under Node 26 with 8 million characters: only runs of the characters of isRunCode throw, and no run of 1 million does.
// WHY only after the error: a text that can be read today keeps its result to the byte, and pays nothing.
import type { Hits } from './patterns.ts'

/** The kind of the mark that stands for a run that could not be read whole. */
export const UNREAD_KIND = 'unread-run'
const LONGEST = 1_000_000
const KEPT = 65_536
const MARK_START = '[JANITOR-REDACTED:'

// Letters, digits and + - . / = _ ~
const isRunCode = (code: number): boolean =>
  (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || (code >= 48 && code <= 57) || code === 43 || code === 45 || code === 46 || code === 47 || code === 61 || code === 95 || code === 126

/** `text` with the middle of each run over LONGEST replaced by `standIn`; KEPT characters stay at each end. */
function shortenRuns(text: string, standIn: string): string {
  let out = ''
  let last = 0
  let start = 0
  for (let i = 0; i <= text.length; i++) {
    if (i < text.length && isRunCode(text.charCodeAt(i))) continue
    if (i - start > LONGEST) {
      out += text.slice(last, start + KEPT) + standIn
      last = i - KEPT
    }
    start = i + 1
  }
  return last === 0 ? text : out + text.slice(last)
}

/** Whether a mark ends at `start` or begins at `end`. */
function touchesMark(text: string, start: number, end: number): boolean {
  if (text.startsWith(MARK_START, end)) return true
  const before = text.slice(Math.max(0, start - 100), start)
  return /\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]$/.test(before)
}

/**
 * `text`, read with stand-ins in it, with one mark for each run that holds a stand-in, and for what a mark left of a shortened run.
 * WHY the whole run and not its middle: a credential that the cut divides would show one half. WHY a long run beside a mark too: a rule with a fixed length can take a part of the stand-in, and then nothing else says that the middle is missing.
 */
function markRuns(text: string, standIn: string, marked: string): { text: string; count: number } {
  let out = ''
  let last = 0
  let count = 0
  let start = 0
  let next = text.indexOf(standIn)
  for (let i = 0; i <= text.length; i++) {
    if (i < text.length && isRunCode(text.charCodeAt(i))) continue
    const holds = next !== -1 && next < i
    if (holds || (i - start >= KEPT / 2 && touchesMark(text, start, i))) {
      // What stays in front: the letters of an escape that the run begins in the middle of, or a JSON string breaks; and the name of an assignment.
      let from = start
      if (text.charAt(from - 1) === '\\') from += /^(?:u[0-9A-Fa-f]{4}|.)/.exec(text.slice(from, from + 5))?.[0].length ?? 0
      from += /^[A-Za-z_][A-Za-z0-9_.-]{0,63}=/.exec(text.slice(from, from + 65))?.[0].length ?? 0
      out += text.slice(last, from) + marked
      last = i
      count++
      if (holds) next = text.indexOf(standIn, i)
    }
    start = i + 1
  }
  return { text: out + text.slice(last), count }
}

/** 24 digits for the number `nth`. WHY the digits 2 to 7 only: they are part of hex, base32, base64 and words alike, so a rule reads over them. */
function digitsOf(nth: number): string {
  let state = nth + 1
  return Array.from({ length: 24 }, () => 2 + ((state = (state * 48271) % 2147483647) % 6)).join('')
}

/**
 * `read(value)`; when that throws a RangeError and `value` holds a run over LONGEST, the same with each such run shortened, and a mark of the kind UNREAD_KIND where a run was not hidden as a secret. Any other error, and a second one, goes to the caller.
 * `mapIn` passes every string of the value through a function, `mapOut` every string of the result.
 */
export function readPastLongRuns<V, R extends { hits: Hits }>(value: V, read: (value: V) => R, mapIn: (value: V, f: (text: string) => string) => V, mapOut: (result: R, f: (text: string) => string) => R): R {
  try {
    return read(value)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    let standIn = ''
    let isTaken = true
    for (let nth = 0; isTaken; nth++) {
      standIn = digitsOf(nth)
      isTaken = false
      mapIn(value, text => {
        if (text.includes(standIn)) isTaken = true
        return text
      })
    }
    let isShorter = false
    const short = mapIn(value, text => {
      const less = shortenRuns(text, standIn)
      if (less.length < text.length) isShorter = true
      return less
    })
    if (!isShorter) throw error
    let count = 0
    const done = mapOut(read(short), text => {
      const marked = markRuns(text, standIn, `${MARK_START}${UNREAD_KIND}]`)
      count += marked.count
      return marked.text
    })
    // WHY it counts as a hit: a caller that sees no hit goes on with the text it had.
    if (count > 0) done.hits[UNREAD_KIND] = (done.hits[UNREAD_KIND] ?? 0) + count
    return done
  }
}
