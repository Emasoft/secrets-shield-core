import { describe, expect, test } from '../../test-support/testing.ts'

import { hasTerminalCode, stripTerminalCodes } from '../escape'

const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const BACKSLASH = String.fromCharCode(92)

describe('stripTerminalCodes removes colour and link codes, keeps cursor moves, and maps every kept character', () => {
  test('plain text is unchanged and every index maps to itself', () => {
    const out = stripTerminalCodes('plain text 42')
    expect(out.clean).toBe('plain text 42')
    expect(out.at).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  test('one colour code is removed and the mapped indices skip it', () => {
    const out = stripTerminalCodes('a' + ESC + '[31m' + 'bc' + ESC + '[0m' + 'd')
    expect(out.clean).toBe('abcd')
    expect(out.at).toEqual([0, 6, 7, 12])
  })

  test('a link code ended by BEL is removed', () => {
    const out = stripTerminalCodes('a' + ESC + ']8;;x' + BEL + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 8])
  })

  test('a link code ended by ESC backslash is removed', () => {
    const out = stripTerminalCodes('a' + ESC + ']8;;x' + ESC + BACKSLASH + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 9])
  })

  test('a cursor move code is kept in clean', () => {
    const input = 'a' + ESC + '[2A' + 'b'
    const out = stripTerminalCodes(input)
    expect(out.clean).toBe(input)
    expect(out.at).toEqual([0, 1, 2, 3, 4, 5])
  })

  test('the empty string gives an empty clean and no indices', () => {
    const out = stripTerminalCodes('')
    expect(out.clean).toBe('')
    expect(out.at).toEqual([])
  })
})

describe('hasTerminalCode', () => {
  test('a colour code is found', () => {
    expect(hasTerminalCode('x' + ESC + '[31m')).toBe(true)
  })

  test('a link code ended by BEL is found', () => {
    expect(hasTerminalCode('x' + ESC + ']8;;y' + BEL)).toBe(true)
  })

  test('a cursor move code is not a terminal code', () => {
    expect(hasTerminalCode('x' + ESC + '[2A')).toBe(false)
  })

  test('plain text and the empty string have no terminal code', () => {
    expect(hasTerminalCode('plain text')).toBe(false)
    expect(hasTerminalCode('')).toBe(false)
  })
})

// WHY (TRDD-Z5T7IXAW, OPEN DEFECTS 2026-12-19 item 1): serialized text carries a colour or erase code written as text (backslash-u001b, U001B, x1b, 033, e) with no ESC byte.
// Each written form is removed like the real code, with fixed expected clean text and index maps.
describe('stripTerminalCodes and hasTerminalCode read colour and erase codes written as text', () => {
  test('a written backslash-u001b colour code is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'u001b[31m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 11])
  })

  test('a written backslash-U001B colour code is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'U001B[31m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 11])
  })

  test('a written backslash-x1b colour code is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'x1b[1m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 8])
  })

  test('a written backslash-033 colour code is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + '033[0m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 8])
  })

  test('a written backslash-e colour code with semicolons is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'e[01;31m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 10])
  })

  test('a written colour code with colon parameters is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'u001b[38:5:1m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 15])
  })

  test('a written erase code is removed', () => {
    const out = stripTerminalCodes('a' + BACKSLASH + 'x1b[K' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 7])
  })

  test('a written erase code with a semicolon is kept, as the real one is', () => {
    const input = 'a' + BACKSLASH + 'e[1;2K' + 'b'
    const out = stripTerminalCodes(input)
    expect(out.clean).toBe(input)
    expect(out.at).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  test('a written cursor move is kept', () => {
    const input = 'a' + BACKSLASH + 'u001b[2A' + 'b'
    const out = stripTerminalCodes(input)
    expect(out.clean).toBe(input)
    expect(out.at).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  test('hasTerminalCode finds a written colour code and a written erase code', () => {
    expect(hasTerminalCode('x' + BACKSLASH + 'u001b[31m')).toBe(true)
    expect(hasTerminalCode('x' + BACKSLASH + 'e[K')).toBe(true)
  })

  test('hasTerminalCode is false for a backslash that starts no code', () => {
    expect(hasTerminalCode('C:' + BACKSLASH + 'edit' + BACKSLASH + 'n[1]')).toBe(false)
    expect(hasTerminalCode('a' + BACKSLASH + 'u001b[2A')).toBe(false)
  })
})

// WHY (TRDD-3NELS1QH): a JSON line read as plain text holds a link code with every ESC, BEL and backslash written as an escape.
describe('stripTerminalCodes reads link codes written as text', () => {
  const link = (esc: string, end: string): string => 'a' + BACKSLASH + esc + ']8;;https://h/x' + end + 'b'

  test('each way to write the end code is read', () => {
    for (const end of ['u0007', 'x07', '007', 'a', 'u001b' + BACKSLASH, 'u001b' + BACKSLASH + BACKSLASH, 'e' + BACKSLASH]) expect(stripTerminalCodes(link('u001b', BACKSLASH + end)).clean).toBe('ab')
    // Written twice or four times: a JSON document inside a JSON string.
    for (const n of [2, 4]) expect(stripTerminalCodes('a' + BACKSLASH.repeat(n) + 'u001b]8;;x' + BACKSLASH.repeat(n) + 'u0007b' + BACKSLASH.repeat(n) + 'u001b[0m').clean).toBe('ab')
    for (const esc of ['x1b', '033', 'e', 'U001B']) expect(stripTerminalCodes(link(esc, BACKSLASH + 'a')).clean).toBe('ab')
  })

  test('the JSON of a link is what is read', () => {
    const text = 'a' + ESC + ']8;;https://h/x' + ESC + BACKSLASH + 'b'
    expect(stripTerminalCodes(JSON.stringify(text)).clean).toBe('"ab"')
  })

  test('a link with no end, or one that crosses the end of its JSON string, is kept', () => {
    for (const input of [link('u001b', ''), 'a' + BACKSLASH + 'u001b]8;;x", "b": "c' + BACKSLASH + 'u0007']) expect(stripTerminalCodes(input).clean).toBe(input)
  })
})

// WHY (TRDD-Z5T7IXAW, ISSUE 18 SPEC 2026-12-19): tput sgr0 in xterm prints the charset switch ESC ( B, and a token right after it stayed visible.
// Only that shape, real or written, is a terminal code; other designators and a (B without ESC stay in clean, with fixed expected maps.
describe('stripTerminalCodes and hasTerminalCode read the charset switch ESC ( B', () => {
  test('ESC ( B is removed and the mapped indices skip it', () => {
    const out = stripTerminalCodes('a' + ESC + '(B' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 4])
  })

  test('ESC ( B followed by ESC [ m is removed', () => {
    const out = stripTerminalCodes('a' + ESC + '(B' + ESC + '[m' + 'b')
    expect(out.clean).toBe('ab')
    expect(out.at).toEqual([0, 7])
  })

  test('another designator, ESC ( 0, is kept', () => {
    const input = 'a' + ESC + '(0' + 'b'
    const out = stripTerminalCodes(input)
    expect(out.clean).toBe(input)
    expect(out.at).toEqual([0, 1, 2, 3, 4])
  })

  test('the written forms of ESC ( B are removed (TRDD-3NELS1QH)', () => {
    for (const code of ['x1b(B', 'u001b(B', '033(B', 'e(B']) {
      const out = stripTerminalCodes('a' + BACKSLASH + code + 'b')
      expect(out.clean).toBe('ab')
      expect(out.at).toEqual([0, code.length + 2])
    }
  })

  test('another designator written as text is kept', () => {
    const input = 'a' + BACKSLASH + 'x1b(0' + 'b'
    expect(stripTerminalCodes(input).clean).toBe(input)
  })

  test('(B) and x(B)y without ESC are ordinary text and kept', () => {
    expect(stripTerminalCodes('(B)').clean).toBe('(B)')
    expect(stripTerminalCodes('(B)').at).toEqual([0, 1, 2])
    expect(stripTerminalCodes('x(B)y').clean).toBe('x(B)y')
    expect(stripTerminalCodes('x(B)y').at).toEqual([0, 1, 2, 3, 4])
  })

  test('hasTerminalCode finds ESC ( B and not (B) or ESC ( 0', () => {
    expect(hasTerminalCode('x' + ESC + '(B')).toBe(true)
    expect(hasTerminalCode('(B)')).toBe(false)
    expect(hasTerminalCode('x' + ESC + '(0')).toBe(false)
  })
})
