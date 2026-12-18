import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../patterns'

// The marker and the secret name are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const name = j('pass', 'word')
const marker = j('[RED', 'ACTED]')

// WHY (secrets-shield-core#12, reversed in v0.4.0): the owner ruled that the library hides everything the janitor's copy hides.
describe('a bracketed redaction marker under a secret name is hidden', () => {
  test('quoted, JSON and escaped-JSON, in upper and lower case', () => {
    for (const value of [marker, marker.toLowerCase()]) {
      for (const line of [j(name, ': "', value, '"'), j(name, ' = "', value, '"'), j('{"', name, '": "', value, '"}'), j('{\\"', name, '\\": \\"', value, '\\"}')]) {
        const done = redact(line)
        expect(done.hits).toEqual({ assignment: 1 })
        expect(done.text.includes(value)).toBe(false)
      }
    }
  })
})
