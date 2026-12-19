import { describe, expect, test } from 'claude-code/testing'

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
