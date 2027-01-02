// Copies of a hidden value of 8,192 characters or more, which the library looks for with a search of its own (placeOfLong in core/patterns.ts, TRDD-4W9L14BF, item 30).
// That it does not take minutes under node is in tools/tests/long-run.test.ts: bun shows the fault much later.
import { describe, expect, test } from '../../test-support/testing.ts'

import { mark, redact, redactDeep, redactJsonLine } from '../patterns'

const j = (...parts: string[]): string => parts.join('')
const label = ['pa', 'ss', 'wo', 'rd'].join('')
/** An assignment of `value` to the name of a secret. */
const assign = (value: string): string => [label, value].join('=')
const unit = j('QmFzZTY0', 'LXRleHQx', '/9+b')
/** `length` characters of a run in which `unit` stands again and again. */
const run = (length: number): string => unit.repeat(Math.ceil(length / unit.length)).slice(0, length)
const hidden = mark('assignment')

// One below the limit, one at it and two above.
for (const length of [8191, 8192, 9000, 20_011]) {
  describe(`a value of ${length} characters that repeats itself`, () => {
    test('each whole copy is hidden, and what is left of a run stays', () => {
      const value = run(length)
      expect(redact(`${assign(value)}\n${value} and ${run(2 * length + 40)}`).text).toBe(`${assign(hidden)}\n${hidden} and ${hiddenRun(length, 2 * length + 40)}`)
      expect(redact(`${assign(value)}\n${value.slice(0, -1)}# x`).text).toBe(`${assign(hidden)}\n${value.slice(0, -1)}# x`)
    })

    test('a copy that starts in the middle of a longer run is found', () => {
      const value = run(length - 1) + '.'
      expect(redact(`${assign(value)}\n${run(unit.length * 3)}${value} x`).text).toBe(`${assign(hidden)}\n${run(unit.length * 3)}${hidden} x`)
    })

    test('the forms of JSON and of a URL are hidden too', () => {
      const value = run(length - 1) + 'Z'
      expect(redact(`${assign(value)}\nhttp://example.com/?q=${encodeURIComponent(value)}`).text).toBe(`${assign(hidden)}\nhttp://example.com/?q=${hidden}`)
      const line = redactJsonLine(JSON.stringify({ a: `${assign(value)}`, b: `see ${value} there` }).replaceAll('/', '\\/')).text
      expect(JSON.parse(line)).toEqual({ a: `${assign(hidden)}`, b: `see ${hidden} there` })
      expect(redactDeep({ a: `${assign(value)}`, b: [`see ${value}${value} there`] }).value).toEqual({ a: `${assign(hidden)}`, b: [`see ${hidden}${hidden} there`] })
    })
  })
}

/** A run of `all` characters after the copies of its first `length` characters were hidden. A copy starts where a unit starts, so a few characters can stand between two of them. */
function hiddenRun(length: number, all: number): string {
  const whole = run(all)
  let out = ''
  let at = 0
  for (;;) {
    const start = Math.ceil(at / unit.length) * unit.length
    if (start + length > all) return out + whole.slice(at)
    out += whole.slice(at, start) + hidden
    at = start + length
  }
}
