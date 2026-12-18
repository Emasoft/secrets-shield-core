
import { redact } from '../patterns'

// Fake digests are assembled at run time from a short repeated piece.
const hex = (length: number): string => 'a1b2c3d4'.repeat(length / 8)

// WHY (secrets-shield-core#11, reversed in v0.4.0): a password can be written in the shape of a digest, and the owner ruled that the library hides everything the janitor's copy hides.
describe('a digest under a secret name is hidden like any other value', () => {
  test('every algorithm and name, as a JSON member', () => {
    for (const [algorithm, length] of [['sha1', 40], ['sha256', 64], ['sha384', 96], ['sha512', 128]] as const) {
      for (const name of ['secrets.txt', 'api_key', 'password', 'token']) {
        const done = redact(`  "${name}": "${algorithm}:${hex(length)}",`)
        expect(done.hits).toEqual({ assignment: 1 })
        expect(done.text.includes(hex(8))).toBe(false)
      }
    }
  })
})
