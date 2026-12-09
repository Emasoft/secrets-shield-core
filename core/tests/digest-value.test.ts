import { describe, expect, test } from 'claude-code/testing'

import { redact, redactDeep, redactJsonLine } from '../patterns'

// Fake digests are assembled at run time from a short repeated piece.
const hex = (length: number): string => 'a1b2c3d4'.repeat(length / 8)

describe('a whole digest with its algorithm prefix is not a secret (secrets-shield-core#11)', () => {
  const lengths: [string, number][] = [['sha1', 40], ['sha256', 64], ['sha384', 96], ['sha512', 128]]
  const names = ['.janitor-secret-allow', 'secrets.txt', 'secret-allow', 'api_key', 'password', 'token']
  for (const [algorithm, length] of lengths) {
    const digest = `${algorithm}:${hex(length)}`
    for (const name of names) {
      test(`${algorithm} under "${name}" as a JSON member, a quoted and an unquoted assignment`, () => {
        for (const line of [`  "${name}": "${digest}",`, `${name} = "${digest}"`, `${name}: ${digest}`]) {
          const done = redact(line)
          expect(done.text).toBe(line)
          expect(done.hits).toEqual({})
        }
      })
    }
  }
  test('the same line through redactDeep and redactJsonLine is left alone too', () => {
    const digest = `sha256:${hex(64)}`
    const line = `{"secrets.txt": "${digest}"}`
    expect(redactDeep({ 'secrets.txt': digest }).hits).toEqual({})
    expect(redactJsonLine(line).text).toBe(line)
  })
  test('a digest one character short or long, or with a stray character, is still hidden', () => {
    for (const value of [`sha256:${hex(64).slice(1)}`, `sha256:${hex(64)}a`, `sha256:${hex(64)}-`, `sha256:${hex(64).slice(0, 63)}g`, `sha256${hex(64)}`, `x-sha256:${hex(64)}`]) {
      const done = redact(`  "secrets.txt": "${value}",`)
      expect(done.hits).toEqual({ assignment: 1 })
      expect(done.text.includes(hex(8))).toBe(false)
    }
  })
  test('the digest of another algorithm length is not exempt', () => {
    const key = names[4]
    expect(redact(`"${key}": "sha256:${hex(40)}"`).hits).toEqual({ assignment: 1 })
    expect(redact(`"${key}": "sha1:${hex(64)}"`).hits).toEqual({ assignment: 1 })
  })
})
