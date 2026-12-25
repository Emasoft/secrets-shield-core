// secrets-shield-core#28: the pattern for assignment lines took seconds on a quote with a long run of blanks behind it. The line is read once now and gives the same result.
import { describe, expect, test } from 'claude-code/testing'

import { mark, redact } from '../patterns'
import { measureLinear } from './load/timing'

const value = ['Zq7Lm4', 'Rt9Wx2kVb8'].join('')
const hidden = mark('assignment')

describe('assignment lines (secrets-shield-core#28)', () => {
  test('the time grows with the length', { timeoutMs: 120000 }, () => {
    for (const [head, fill] of [["a='", ' '], ["password='", ' '], ['token: "', '\t'], ["a='", "' "], ["a='", ' #']] as const) {
      const make = (n: number): string => head + fill.repeat(n / fill.length) + 'z'
      expect([head, fill, measureLinear(text => redact(text).text.length, make, 16 * 1024, 128 * 1024).verdict]).toEqual([head, fill, 'linear'])
    }
  })

  test('the quote, the end of the line and a comment are parted as before', () => {
    const forms: Array<(v: string) => string> = [
      v => `password='${v}'`,
      v => `password='${v}'${' '.repeat(5000)}# note`,
      v => `password=${v}${' '.repeat(5000)}`,
      v => `export API_TOKEN="${v}"; // note`,
      v => `const token: string = \`${v}\`,`,
      v => `db_password: ${v}\r\nname: "x"\r\nsecret="${v}"`,
    ]
    for (const form of forms) expect(redact(form(value)).text).toBe(form(hidden))
    // A quote that never closes goes with the value, as in v0.4.0.
    expect(redact(`password='${value}`).text).toBe(`password=${hidden}`)
    for (const text of ["password=''", 'token = get_token()', `a='${' '.repeat(5000)}z`, 'password == other']) expect(redact(text)).toEqual({ text, hits: {} })
  })
})
