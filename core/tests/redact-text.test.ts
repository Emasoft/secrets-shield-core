import { describe, expect, test } from '../../test-support/testing.ts'

import { redactDeep, redactText } from '../patterns'

// Direct contract test. A redact-bridge test also reaches redactText through op 'both'.
// The fake secret is assembled at run time, so no line of this file reads as a literal secret.
const j = (...parts: string[]) => parts.join('')
const v = j('q7Wm', 'X2Lp9Rt4Zk')
const input = `first line\nDB_PASSWORD=${v}\nlast line`

describe('redactText', () => {
  test('hides a secret in a multi-line string, keeps the other lines, and reports a hit', () => {
    const { text, hits } = redactText(input)
    const lines = text.split('\n')
    expect(text).not.toContain(v)
    expect(lines.length).toBe(3)
    expect(lines[0]).toBe('first line')
    expect(lines[2]).toBe('last line')
    expect(Object.keys(hits).length).toBeGreaterThan(0)
  })

  test('returns a string with no secret identical, with empty hits', () => {
    const plain = 'first line\nnothing secret here\nlast line'
    const { text, hits } = redactText(plain)
    expect(text).toBe(plain)
    expect(hits).toEqual({})
  })

  test('text and hits equal what redactDeep returns for the same input', () => {
    const { text, hits } = redactText(input)
    const deep = redactDeep(input)
    expect(text).toBe(deep.value as string)
    expect(hits).toEqual(deep.hits)
  })
})
