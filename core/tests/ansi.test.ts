import { describe, expect, test } from '../../test-support/testing.ts'

import { hiddenRanges, redactAnsi } from '../ansi'
import { mark } from '../patterns'

// Every secret and every secret name is assembled at run time, so no line of this file reads as a secret.
const j = (...parts: string[]) => parts.join('')
const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const token = j('gh', 'p_', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8')
const name = j('pass', 'word')
const value = j('Zq7k', 'P2mX9', 'vLt4')
const stars = (n: number) => '*'.repeat(n)
const sgr = (codes: string) => j(ESC, '[', codes, 'm')
const csi = (rest: string) => j(ESC, '[', rest)
const link = (address: string, label: string) => j(ESC, ']8;;', address, ESC, '\\', label, ESC, ']8;;', ESC, '\\')

/** `build(secret)` must come back as `build` of the same number of stars. */
const masked = (build: (secret: string) => string, secret: string, kind: string) =>
  expect(redactAnsi(build(secret))).toEqual({ text: build(stars(secret.length)), hits: { [kind]: 1 } })
const untouched = (text: string) => expect(redactAnsi(text)).toEqual({ text, hits: {} })

describe('redactAnsi: only the characters of a secret change', () => {
  test('a coloured token is masked one star per character and the colour codes stay', () => {
    masked(secret => j(sgr('1;5;32'), secret, sgr('0'), ' done'), token, 'github-token')
  })

  test('a token cut by a colour code at any place is masked in both pieces', () => {
    for (let cut = 1; cut < token.length; cut++) {
      const build = (secret: string) => j(secret.slice(0, cut), sgr('01;31'), csi('K'), secret.slice(cut))
      masked(build, token, 'github-token')
    }
  })

  test('a coloured assignment keeps its name and its colours', () => {
    masked(secret => j(sgr('1'), name, sgr('0'), ': ', sgr('38;2;255;0;0'), secret, sgr('0')), value, 'assignment')
  })

  test('a value inside a drawn box is masked and the box stays', () => {
    masked(secret => j('┌──────────┐\n│ ', name, ': ', secret, '   │\n└──────────┘'), value, 'assignment')
    masked(secret => j('| ', name, ': ', secret, ' |'), value, 'assignment')
  })

  test('a box drawn with the line-drawing character set, as a curses menu draws it, keeps its letters and loses the value', () => {
    const bar = j(ESC, '(0', 'x', ESC, '(B')
    masked(secret => j(csi('7;11H'), bar, ' ', sgr('4'), name, ': ', sgr('32'), secret, csi('7;54H'), bar), value, 'assignment')
    const shifted = j(String.fromCharCode(14), 'x', String.fromCharCode(15))
    masked(secret => j(ESC, ')0', shifted, ' ', name, ': ', secret, ' ', shifted), value, 'assignment')
  })

  test('a line-drawing set that is never switched off does not hide the text after it from the scan', () => {
    const rows = (secret: string) => j('qqqq\n', name, ': ', secret, '\n')
    masked(secret => j(ESC, '(0', rows(secret)), value, 'assignment')
    masked(secret => j(ESC, ')0', String.fromCharCode(14), rows(secret)), value, 'assignment')
    masked(secret => j(ESC, '(0qqqq', ESC, 'c\n', rows(secret)), value, 'assignment')
    masked(secret => j(ESC, '(0qqqq', csi('!p'), '\n', rows(secret)), value, 'assignment')
  })

  test('after an unfinished drawing or a terminal reset, a secret in a box or placed by a cursor move is still masked', () => {
    const boxed = (secret: string) => j('| ', name, ': ', secret, ' |')
    for (const opener of [j(ESC, '(0qqqq'), j(ESC, '(0qqqq', ESC, 'c'), j(ESC, '(0qqqq', csi('!p'))]) {
      masked(secret => j(opener, csi('4;5H'), boxed(secret)), value, 'assignment')
      masked(secret => j(opener, '\n', boxed(secret)), value, 'assignment')
    }
  })

  test('a drawn border that touches a secret keeps its letter', () => {
    const bar = j(ESC, '(0', 'x', ESC, '(B')
    masked(secret => j(name, ': ', secret, bar), value, 'assignment')
  })

  test('a secret that goes on into the drawing set is masked to its end', () => {
    const head = j('Zq', '7')
    const tail = j('kpmxvlt', 'kpmxvlt')
    expect(redactAnsi(j(name, ': ', head, ESC, '(0', tail, ESC, '(B')).text).toBe(j(name, ': ', stars(3), ESC, '(0', stars(14), ESC, '(B'))
  })

  test('a line drawn after a secret label is left as it is and is no hit, with or without corners', () => {
    for (const line of ['q'.repeat(20), j('l', 'q'.repeat(20), 'k'), j('t', 'q'.repeat(20), 'u')]) untouched(j(name, ': ', ESC, '(0', line, ESC, '(B'))
  })

  test('words written while the drawing set was on are scanned, also when the set is switched off after them', () => {
    for (const closer of [j(ESC, '(B'), j(ESC, 'c')]) {
      masked(secret => j(ESC, '(0', name, ': ', secret, closer), value, 'assignment')
      masked(secret => j(ESC, '(0', name, sgr('0'), ': ', secret, closer), value, 'assignment')
      masked(secret => j(ESC, '(0', name.toUpperCase(), '=', secret, closer), value, 'assignment')
    }
  })

  test('a board or lantern symbol beside a border is part of the drawing', () => {
    for (const symbols of ['xh', 'xi', 'x0x', 'qq+']) {
      masked(secret => j(ESC, '(0', symbols, ESC, '(B ', name, ': ', secret), value, 'assignment')
    }
  })

  test('a menu drawn with cursor moves is masked in place', () => {
    masked(secret => j(csi('2J'), csi('3;5H'), 'Settings', csi('4;5H'), name, ': ', secret, csi('5;5H'), 'Quit'), value, 'assignment')
  })

  test('a label and the value a cursor move placed on the same row are read together', () => {
    masked(secret => j(name, ':', csi('20G'), secret), value, 'assignment')
  })

  test('the visible text of a link is masked and the link still works', () => {
    masked(secret => link('https://example.com/docs', secret), token, 'github-token')
  })

  test('titles, device strings, charset selects, cursor saves and control characters come back byte for byte', () => {
    const around = j(ESC, ']0;my title', BEL, ESC, 'Pq#0;1;2', ESC, '\\', ESC, '(B', ESC, '7', csi('?25l'), String.fromCharCode(14), BEL)
    masked(secret => j(around, secret, around), token, 'github-token')
  })

  test('a private key keeps its line breaks', () => {
    const edge = (word: string) => j('-----', word, ' RSA PRIVATE ', 'KEY-----')
    const key = j(edge('BEGIN'), '\n', 'MIIEowIBAAKCAQEA'.repeat(4), '\n', edge('END'))
    const done = redactAnsi(j(sgr('2'), key, sgr('0'), '\nnext'))
    expect(done.text).toBe(j(sgr('2'), key.replace(/[^\n]/g, '*'), sgr('0'), '\nnext'))
    expect('ansi-unlocated' in done.hits).toBe(false)
  })

  test('a wide character becomes two stars, so the columns after it do not move', () => {
    const wide = j('Zq7k', '密码', 'P2mX9vLt4')
    expect(redactAnsi(j(name, ': ', wide, sgr('0'))).text).toBe(j(name, ': ', stars(wide.length + 2), sgr('0')))
  })

  test('text with no secret comes back identical', () => {
    untouched(j(sgr('32'), 'ok', sgr('0'), ' ', link('https://example.com', 'docs'), '\n│ menu │\r\n', csi('2;3H'), '密码 🚀'))
    untouched('')
  })

  test('a second run changes nothing', () => {
    const once = redactAnsi(j('│ ', name, ': ', value, ' │ ', sgr('31'), token, sgr('0'))).text
    untouched(once)
  })

  test('an escape sequence with no end does not hide the text after it from the scan', () => {
    masked(secret => j(ESC, ']0;cut off\n', secret), token, 'github-token')
  })

  // A code that was cut off takes the characters behind it up to the first that can end a code (TRDD-4W9L14BF, item 29).
  const cutCodes = [ESC, csi(''), csi(' '), csi('0'), csi('0 '), csi('1;31'), csi('38;5;196'), csi('?25'), '\x9b', '\x9b0', '\x9b1;31']

  test('a private key behind a colour code that was cut off is masked, and what the code took stays', () => {
    const edge = (word: string) => j('-----', word, ' PRIVATE ', 'KEY-----')
    const body = 'MIIEowIBAAKCAQEA'.repeat(4)
    for (const cut of cutCodes) {
      const done = redactAnsi(j('x ', cut, edge('BEGIN'), '\n', body, '\n', edge('END'), '\nnext'))
      // The five dashes and the B end the code for a terminal.
      const took = edge('BEGIN').slice(0, 6)
      expect(done).toEqual({ text: j('x ', cut, took, stars(edge('BEGIN').length - took.length), '\n', stars(body.length), '\n', stars(edge('END').length), '\nnext'), hits: { 'private-key': 1 } })
    }
  })

  test('a token, an assignment and an option behind a colour code that was cut off are masked, and the letter the code took stays', () => {
    const option = j('--', name, ' ')
    for (const cut of cutCodes) {
      masked(secret => j('x ', cut, token.slice(0, 1), secret), token.slice(1), 'github-token')
      masked(secret => j(cut, name, '=', secret), value, 'assignment')
      expect(redactAnsi(j(cut, option, value)).text).toBe(j(cut, option, stars(value.length)))
    }
  })

  test('a cursor move between a name and its value is no cut code, also when a code that was cut stands in front of the name', () => {
    for (const cut of [ESC, csi(''), csi('0'), csi('1;31')]) masked(secret => j(cut, name, ':', csi('20G'), secret), value, 'assignment')
  })

  test('words behind cursor moves, modes and scroll regions come back as they were', () => {
    for (const code of ['2A', '3B', '4C', '20G', '5d', '?25h', '?25l', '4h', '1;24r', '0 q', '!p', '3g', '2;1;1t', '4P', '2L', '3M', 's', 'u', '?1;2c']) untouched(j(csi(code), 'host: example, page 3 of 5 ', csi(code), 'assword reset'))
  })

  test('text after an 8-bit string opener is still scanned', () => {
    masked(secret => j(String.fromCharCode(0x9d), '0;', secret, BEL), token, 'github-token')
  })

  test('KNOWN MISS ansi-hidden-payload: a secret inside a link address or a window title stays in the output', () => {
    untouched(link(j('https://example.com/', token), 'docs'))
    untouched(j(ESC, ']0;', token, BEL))
  })

  test('KNOWN MISS ansi-drawn-in-pieces: a token drawn in two pieces by a cursor move is not found, the same token in one piece is', () => {
    untouched(j(token.slice(0, 20), csi('21G'), token.slice(20)))
    masked(secret => j(secret, csi('21G')), token, 'github-token')
  })

  test('a value of only drawing letters is masked, also inside a finished drawing', () => {
    const letters = j('zqkwtmxv', 'lpynzqkw')
    masked(secret => j(name, ': ', ESC, '(0', secret, ESC, '(B'), letters, 'assignment')
  })

  test('a border and a name in one drawing stretch hide the value, whatever letters it holds (the mid-line pass reads the name after the border)', () => {
    const row = (secret: string) => j(ESC, '(0x ', name.toUpperCase(), '=', secret, ' x', ESC, '(B')
    masked(row, j('ABC123', 'DEF456', 'GHI789'), 'assignment')
    masked(row, value, 'assignment')
  })

  test('KNOWN MISS ansi-few-symbols: a value of at most three different drawing letters inside a finished drawing is not found, four are', () => {
    const drawn = (secret: string) => j(name, ': ', ESC, '(0', secret, ESC, '(B')
    untouched(drawn('kqkqkqkqkqkqkqkqkq'))
    masked(drawn, 'kqwtkqwtkqwtkqwtkq', 'assignment')
  })

  test('a number between two strings of JSON is masked in its place, and nothing else', () => {
    const number = j('8261', '9374', '052')
    const list = `["${name}=",${number},"y"]`
    expect(redactAnsi(`${sgr('32')}${list}${sgr('0')} done`).text).toBe(`${sgr('32')}["${name}=",${stars(11)},"y"]${sgr('0')} done`)
    const both = redactAnsi(`{"${name}":"${value}","l":${list}} done`).text
    expect([both.includes(value), both.includes(number), both.endsWith('"y"]} done')]).toEqual([false, false, true])
  })
})

describe('hiddenRanges: where the markers were', () => {
  const m = mark('x')

  test('finds each replaced stretch', () => {
    expect(hiddenRanges('a SECRET b OTHER', j('a ', m, ' b ', m))).toEqual([[2, 8], [11, 16]])
  })

  test('covers every possible place when the text between two markers occurs twice', () => {
    expect(hiddenRanges('AAA x BBB x CCC', j(m, ' x ', m))).toEqual([[0, 9], [6, 15]])
  })

  test('markers that touch are one stretch, and a marker already in the text is not a stretch', () => {
    expect(hiddenRanges('k=ABCDEF;', j('k=', m, m, ';'))).toEqual([[2, 8]])
    expect(hiddenRanges(j('see ', m), j('see ', m))).toEqual([])
  })

  test('says so when the output is not the input with stretches replaced', () => {
    expect(hiddenRanges('abc', 'abd')).toBe(undefined)
    expect(hiddenRanges('abc', j('x', m))).toBe(undefined)
    expect(hiddenRanges('abc', j('abc', m))).toBe(undefined)
  })
})
