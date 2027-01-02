import { describe, expect, test } from '../../test-support/testing.ts'

import { redact, redactJsonLine } from '../patterns'

// Fake digests are assembled at run time from a short repeated piece.
const hex = (length: number): string => 'a1b2c3d4'.repeat(length / 8)

// WHY (secrets-shield-core#11, reversed in v0.4.0): a password can be written in the shape of a digest, and the owner ruled that the library hides everything that the copy of the first consumer hides.
describe('a digest under a secret name is hidden like any other value', () => {
  test('every algorithm and name, as a JSON member, a quoted and an unquoted assignment', () => {
    for (const [algorithm, length] of [['sha1', 40], ['sha256', 64], ['sha384', 96], ['sha512', 128]] as const) {
      for (const name of ['.janitor-secret-allow', 'secrets.txt', 'secret-allow', 'api_key', 'password', 'token']) {
        const digest = `${algorithm}:${hex(length)}`
        // A name that starts with a dot is read as a JSON member only, in this library and in the copy of the first consumer.
        const assignments = name.startsWith('.') ? [] : [`${name} = "${digest}"`, `${name}: ${digest}`]
        for (const line of [`  "${name}": "${digest}",`, ...assignments]) {
          const done = redact(line)
          expect(done.hits).toEqual({ assignment: 1 })
          expect(done.text.includes(hex(8))).toBe(false)
        }
      }
    }
  })
  test('the same value through redactJsonLine is hidden too', () => {
    const name = ['secrets', 'txt'].join('.')
    expect(redactJsonLine(JSON.stringify({ [name]: `sha256:${hex(64)}` })).text.includes(hex(8))).toBe(false)
  })
})
