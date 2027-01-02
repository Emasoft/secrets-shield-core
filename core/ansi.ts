// Redaction of terminal output that holds ANSI escape codes. The output is printed again as it was (a menu, a popup, a
// coloured log), so nothing is stripped and nothing moves: only the characters of a secret that show on screen are
// replaced, each by as many `*` as the character takes columns.
// WHY a function of its own and not a change to redact(): redact() writes a marker whose length is not the length of the
// secret, which breaks a drawn layout, and consumers already depend on its output.

import { MARK_BODY, redact, type Hits } from './patterns.ts'

// One escape sequence or control character. In order: CSI (colours, cursor moves, erase); the string sequences that end
// in BEL or ST (OSC: links, titles, clipboard; DCS, SOS, PM, APC); every other escape; a lone control character. Tab,
// line feed and carriage return are text.
// WHY the 8-bit openers of those string sequences are not read as openers: a terminal in UTF-8 mode may print what follows
// them, and text read as a sequence is never scanned. Each is only a control character here.
// WHY a string sequence with no end matches only its two opening bytes (by the third part): the text after it is then
// still read, so a cut stream cannot hide a secret from the scan.
const SEQUENCE = new RegExp(
  [
    String.raw`(?:\x1b\[|\x9b)[0-?]*[ -/]*[@-~]`,
    String.raw`\x1b[\]PX^_][^\x07\x1b\x9c\r\n]*(?:\x07|\x9c|\x1b\\)`,
    String.raw`\x1b[ -/]*[0-~]`,
    String.raw`[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]`,
  ].join('|'),
  'g',
)

/** What a sequence does to the reading order: '' when the text goes on where it was, ' ' when the cursor may move along its row, '\n' when it leaves the row. */
function cursorGap(sequence: string): '' | ' ' | '\n' {
  if (sequence.startsWith('\x1b[') || sequence.startsWith('\x9b')) {
    const final = sequence.charAt(sequence.length - 1)
    if ('ABEFSTdeu'.includes(final)) return '\n'
    return 'CDGHIZaf`'.includes(final) ? ' ' : ''
  }
  return ['\x1b8', '\x1bD', '\x1bE', '\x1bM'].includes(sequence) ? '\n' : ''
}

// WHY four readings of one screen: on a line of its own is where redact() reads a secret name. `joined` keeps what is on
// one row together (a label and the value a cursor move placed after it). `split` starts a new line at every cursor move,
// box line and `|`, so a name inside a menu or a popup opens its line. Both read the letters of the DEC line-drawing set
// as the lines they show. `rawJoined` and `rawSplit` are the same two with those letters read as text, because a stream
// can switch to that set and never switch back. All four have the same length, so `at` serves all: `at[i]` is the place in
// the input of the character i, or -1 for a character that stands for a cursor move.
// `letters`: the places of the letters written in the line-drawing set. `borders`: the places of the symbols of a finished
// drawing, one that was switched off again and holds nothing but drawing symbols and spaces.
type Screen = { joined: string; split: string; rawJoined: string; rawSplit: string; at: number[]; letters: Set<number>; borders: Set<number> }
const BOX = /[|─-▟]/g
// In the DEC line-drawing set the characters from ` to ~ show as lines and symbols. Some programs also draw arrows and a
// block with `+ , - . 0`; not every terminal shows those as symbols.
const LETTERS = /[`-~]/g
const DRAWN = /[`-~+,.0-]/g
const DRAWING = /^[`-~+,.0\s-]*$/

function readScreen(text: string): Screen {
  const joined: string[] = []
  const split: string[] = []
  const rawJoined: string[] = []
  const rawSplit: string[] = []
  const at: number[] = []
  const letters = new Set<number>()
  const borders = new Set<number>()
  let done = 0
  // The DEC line-drawing set: a program draws a box by switching to it (`ESC ( 0`, or `ESC ) 0` and shift out) and writing
  // letters that show as lines; a curses menu does this.
  const sets = ['B', 'B']
  let active = 0
  // What was written since the switch to that set.
  let stretch: Array<{ index: number; from: number; piece: string }> = []
  const show = (end: number): void => {
    if (end <= done) return
    const piece = text.slice(done, end)
    const boxed = piece.replace(BOX, '\n')
    rawJoined.push(piece)
    rawSplit.push(boxed)
    if (sets[active] === '0') {
      stretch.push({ index: joined.length, from: at.length, piece })
      for (const match of piece.matchAll(LETTERS)) letters.add(at.length + match.index)
      joined.push(piece.replace(LETTERS, ' '))
      split.push(piece.replace(LETTERS, '\n').replace(BOX, '\n'))
    } else {
      joined.push(piece)
      split.push(boxed)
    }
    for (let i = done; i < end; i++) at.push(i)
  }
  const endStretch = (): void => {
    if (stretch.every(({ piece }) => DRAWING.test(piece))) {
      for (const { index, from, piece } of stretch) {
        joined[index] = piece.replace(DRAWN, ' ')
        split[index] = piece.replace(DRAWN, '\n').replace(BOX, '\n')
        for (const match of piece.matchAll(DRAWN)) borders.add(from + match.index)
      }
    }
    stretch = []
  }
  for (const match of text.matchAll(SEQUENCE)) {
    show(match.index)
    const sequence = match[0]
    done = match.index + sequence.length
    if (sequence === '\x0e') active = 1
    else if (sequence === '\x0f') active = 0
    else if (sequence.length === 3 && sequence.startsWith('\x1b(')) sets[0] = sequence.charAt(2)
    else if (sequence.length === 3 && sequence.startsWith('\x1b)')) sets[1] = sequence.charAt(2)
    else if (sequence === '\x1bc' || sequence === '\x1b[!p') {
      // A terminal reset, full or soft, goes back to normal text.
      sets.fill('B')
      active = 0
    }
    if (sets[active] !== '0') endStretch()
    const gap = cursorGap(sequence)
    if (gap !== '') {
      joined.push(gap)
      rawJoined.push(gap)
      split.push('\n')
      rawSplit.push('\n')
      at.push(-1)
    }
  }
  show(text.length)
  return { joined: joined.join(''), split: split.join(''), rawJoined: rawJoined.join(''), rawSplit: rawSplit.join(''), at, letters, borders }
}

// Not global: String.split ignores lastIndex, and the capture group keeps each marker as an odd entry.
const MARK_CUT = new RegExp('(' + MARK_BODY + ')')

/**
 * The stretches of `before` that were replaced by markers to give `after`, as [start, end) pairs; undefined when `after`
 * is not `before` with stretches replaced by markers. Exported for tests, not a consumer contract.
 */
export function hiddenRanges(before: string, after: string): Array<[number, number]> | undefined {
  const parts = after.split(MARK_CUT)
  // pieces: the text that stayed. runs[i]: the markers between pieces[i] and pieces[i + 1]; markers that touch are one run.
  const pieces = [parts[0] ?? '']
  const runs: string[] = []
  let run = ''
  for (let i = 1; i < parts.length; i += 2) {
    run += parts[i] ?? ''
    const next = parts[i + 1] ?? ''
    if (next === '' && i + 2 < parts.length) continue
    runs.push(run)
    pieces.push(next)
    run = ''
  }
  if (runs.length === 0) return before === after ? [] : undefined
  const last = pieces.length - 1
  const head = pieces[0] ?? ''
  const tail = pieces[last] ?? ''
  if (!before.startsWith(head) || !before.endsWith(tail)) return undefined
  // WHY each piece is placed twice, as early and as late as it can be: the text between two markers may also occur inside
  // a secret (a space inside a quoted passphrase), and taking the first place would leave the rest of that secret on
  // screen. The true place lies between the two, so a hidden stretch runs from the earliest end of the piece before it to
  // the latest start of the piece after it. When a place is in doubt, more is masked, never less.
  const earliest = [0]
  let from = head.length
  for (let i = 1; i < last; i++) {
    const piece = pieces[i] ?? ''
    // + 1: a marker replaced at least one character.
    const found = before.indexOf(piece, from + 1)
    if (found === -1) return undefined
    earliest.push(found)
    from = found + piece.length
  }
  const tailAt = before.length - tail.length
  if (tailAt <= from) return undefined
  const latest = new Array<number>(pieces.length).fill(0)
  latest[last] = tailAt
  for (let i = last - 1; i > 0; i--) {
    const piece = pieces[i] ?? ''
    latest[i] = before.lastIndexOf(piece, (latest[i + 1] ?? 0) - piece.length - 1)
  }
  const ranges: Array<[number, number]> = []
  runs.forEach((markers, i) => {
    const start = (earliest[i] ?? 0) + (pieces[i] ?? '').length
    const end = latest[i + 1] ?? 0
    // A marker that was already in the text stands for itself: nothing was hidden there.
    if (before.slice(start, end) !== markers) ranges.push([start, end])
  })
  return ranges
}

const QUOTED_MARK = new RegExp('"(' + MARK_BODY + ')"', 'g')
/**
 * hiddenRanges, and once more without the quotes around the markers when a place was not found. WHY: a number between two strings of JSON (`["password=",123...,"y"]`) becomes a marker in quotes that the text did not have, and all of the
 * text was masked for it. A value in quotes is then masked with its quotes.
 */
function placesHidden(before: string, after: string): Array<[number, number]> | undefined {
  return hiddenRanges(before, after) ?? hiddenRanges(before, after.replace(QUOTED_MARK, '$1'))
}

// Line breaks, tabs and box lines hold a layout together and are no part of a secret, so they are never masked.
const LAYOUT = /^[\n\r\t─-▟]$/
// oxlint-disable-next-line no-misleading-character-class -- the zero-width joiner is listed on its own, as a character without a column
const NO_COLUMN = /^[\p{Mn}\p{Me}\u200b-\u200f\u2060\ufe00-\ufe0f]$/u
const TWO_COLUMNS = /^[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3fffd}\p{Emoji_Presentation}]$/u

/** What one character of a secret becomes: as many `*` as it takes columns on screen. */
function mask(char: string): string {
  if (LAYOUT.test(char)) return char
  if (NO_COLUMN.test(char)) return ''
  return TWO_COLUMNS.test(char) ? '**' : '*'
}

const isHighSurrogate = (code: number): boolean => code >= 0xd800 && code <= 0xdbff
const isLowSurrogate = (code: number): boolean => code >= 0xdc00 && code <= 0xdfff

/** `text` with the characters flagged in `hidden` masked and everything else as it was. */
function paint(text: string, at: number[], hidden: Uint8Array): string {
  const parts: string[] = []
  let done = 0
  at.forEach((place, i) => {
    if (hidden[i] !== 1 || place < 0) return
    // A character outside the first 65,536 is two units: it is masked once, whole.
    const second = place > 0 && isLowSurrogate(text.charCodeAt(place)) && isHighSurrogate(text.charCodeAt(place - 1))
    const start = second ? place - 1 : place
    if (start < done) return
    const char = String.fromCodePoint(text.codePointAt(start) ?? 0)
    parts.push(text.slice(done, start), mask(char))
    done = start + char.length
  })
  parts.push(text.slice(done))
  return parts.join('')
}

/**
 * `text` (terminal output with ANSI escape codes) with each character of a secret that shows on screen replaced by `*`,
 * one per column. Every escape sequence comes back byte for byte, a link address, a window title and a clipboard payload
 * included, so a secret inside one of those stays in the output.
 * `hits` counts the secrets by kind (it can count low when a menu and a plain line hold different secrets of one kind;
 * what is masked does not depend on the count). The kind `ansi-unlocated` means a secret was found and its place was not: every
 * visible character is then masked.
 */
export function redactAnsi(text: string): { text: string; hits: Hits } {
  const screen = readScreen(text)
  const { at, letters, borders } = screen
  const hidden = new Uint8Array(at.length)
  const hits: Hits = {}
  const scan = (reading: string, keep: (start: number, end: number) => (i: number) => boolean): void => {
    const done = redact(reading)
    const ranges = placesHidden(reading, done.text)
    if (ranges === undefined) {
      for (const [kind, n] of Object.entries(done.hits)) hits[kind] = Math.max(hits[kind] ?? 0, n)
      hidden.fill(1)
      hits['ansi-unlocated'] = 1
      return
    }
    // A reading counts its finds only when it masks something: a find that is left as it is (a drawn line) is no hit.
    let masks = false
    for (const [start, end] of ranges) {
      const kept = keep(start, end)
      for (let i = start; i < end; i++) {
        if (kept(i)) continue
        hidden[i] = 1
        masks = true
      }
    }
    // The readings find mostly the same secrets, so a kind counts as its larger number, not the sum.
    if (masks) for (const [kind, n] of Object.entries(done.hits)) hits[kind] = Math.max(hits[kind] ?? 0, n)
  }
  // Where the line-drawing letters are read as lines, they are not part of anything found.
  for (const reading of new Set([screen.joined, screen.split])) scan(reading, () => i => letters.has(i) || borders.has(i))
  // Read as text, a border can run into the secret beside it. Two finds leave drawn symbols alone: a find made of at most
  // three different symbols (a line drawn after a label, with or without corners), and one symbol right after the find (the
  // side of a box touching a value). Everything else is masked, so a secret that goes on into the drawing set does not show.
  // A text with nothing drawn reads the same both ways, so it is not scanned again.
  const raw = letters.size > 0 || borders.size > 0 ? new Set([screen.rawJoined, screen.rawSplit]) : []
  for (const reading of raw) {
    scan(reading, (start, end) => {
      const symbols = new Set<string>()
      let line = true
      for (let i = start; i < end && line; i++) {
        line = borders.has(i)
        symbols.add(reading.charAt(i))
      }
      line = line && symbols.size <= 3
      return i => line || (i === end - 1 && borders.has(i) && !borders.has(i - 1))
    })
  }
  // A sequence can be a code that was cut off and the first characters of the text behind it: `ESC s` before an `sk-` key (TRDD-EIQVEAD9), `ESC [ 3 1 g`
  // before a `ghp_` token, `ESC [ 0 -----B` before the BEGIN line of a private key (TRDD-4W9L14BF, item 29). Further readings keep what such a
  // sequence took, so the rules see the whole value. The sequence itself is never painted.
  const readings = new Map<string, number[]>()
  for (const isCut of CUT_GUESSES) {
    const extra = swallowedReading(text, isCut)
    if (extra !== undefined) readings.set(extra.reading, extra.at)
  }
  const index = new Map(readings.size > 0 ? at.map((place, i) => [place, i]) : [])
  for (const [reading, places] of readings) {
    const done = redact(reading)
    const ranges = placesHidden(reading, done.text)
    // As in scan(): a find with no known place masks everything and says so.
    if (ranges === undefined) hits['ansi-unlocated'] = 1
    let masks = false
    for (const [start, end] of ranges ?? [[0, reading.length]]) {
      for (let i = start; i < end; i++) {
        const seen = index.get(places[i] ?? -1)
        if (seen === undefined || (places[i] ?? -1) < 0 || hidden[seen] === 1 || letters.has(seen) || borders.has(seen)) continue
        hidden[seen] = 1
        masks = true
      }
    }
    if (masks) for (const [kind, n] of Object.entries(done.hits)) hits[kind] = Math.max(hits[kind] ?? 0, n)
  }
  return { text: paint(text, at, hidden), hits }
}

// The sequences that may have taken text: a CSI or an `ESC x`. `numbers` are the parameters of a CSI, `behind` and `letter` what follows them.
// Left as controls, because they stand in all ordinary output: m, K, H and J behind nothing but parameters, a mode switch (`ESC [ ? 25 h`) and the character
// set switches `ESC ( x` and `ESC ) x`.
// oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
const SWALLOWS = /^(?:(?:\x1b\[|\x9b)(?![0-?]*[mKHJ]$|\?[\d;]+[hl]$)(?<numbers>[0-?]*)(?<behind>[ -/]*[@-~])|\x1b(?![[()])(?<letter>[ -/]*[0-~]))$/

// Those without parameters: ESC, ESC [ or the 8-bit CSI and one letter.
// oxlint-disable-next-line no-control-regex -- the escape byte is what this pattern looks for
const BARE = /^(?:(?:\x1b\[|\x9b)(?![mKHJ])[A-Za-z]|\x1b(?![[()])[ -/]*[0-~])$/

// Which of the sequences that SWALLOWS matches one reading takes for cut codes. WHY three answers: a cursor move between a name and its value is a control,
// and reading it as a cut code puts its letter in front of the value, which is then not found. So one reading takes the bare ones only, as releases from
// v0.4.0 do, one takes all of them, and one all but the cursor moves. Readings that come out the same are scanned once.
const CUT_GUESSES: Array<(sequence: string) => boolean> = [sequence => BARE.test(sequence), () => true, sequence => cursorGap(sequence) === '']

/** The text with every escape removed but what each sequence that `isCut` picks took kept (place -1); undefined when it picks none. */
function swallowedReading(text: string, isCut: (sequence: string) => boolean): { reading: string; at: number[] } | undefined {
  const parts: string[] = []
  const at: number[] = []
  let done = 0
  let swallowed = false
  const show = (end: number): void => {
    if (end <= done) return
    parts.push(text.slice(done, end))
    for (let i = done; i < end; i++) at.push(i)
  }
  for (const match of text.matchAll(SEQUENCE)) {
    show(match.index)
    const sequence = match[0]
    done = match.index + sequence.length
    const cut = isCut(sequence) ? SWALLOWS.exec(sequence)?.groups : undefined
    if (cut !== undefined) {
      swallowed = true
      // WHY the line breaks: a byte kept from a later control (`ESC 8`) must not glue onto the end of the value before it, and the numbers of a code that
      // was cut must not glue onto the front of the value behind it (`31ghp_` is no token).
      const kept = '\n' + (cut.numbers ? cut.numbers + '\n' : '') + (cut.behind ?? cut.letter ?? '')
      parts.push(kept)
      for (let i = 0; i < kept.length; i++) at.push(-1)
    } else {
      const gap = cursorGap(sequence)
      if (gap !== '') {
        parts.push(gap)
        at.push(-1)
      }
    }
  }
  show(text.length)
  return swallowed ? { reading: parts.join(''), at } : undefined
}
