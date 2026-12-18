
import { redact } from '../patterns'

// The marker and the secret name are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const name = j('pass', 'word')
const marker = j('[RED', 'ACTED]')

// WHY (secrets-shield-core#12, reversed in v0.4.0): the owner ruled that the library hides everything the janitor's copy hides.
describe('a bracketed redaction marker under a secret name is hidden', () => {
  test('quoted, in upper and lower case', () => {
    for (const value of [marker, marker.toLowerCase()]) {
      expect(redact(j(name, ': "', value, '"'))).toEqual({ text: j(name, ': "[JANITOR-REDACTED:assignment]"'), hits: { assignment: 1 } })
    }
  })
})
