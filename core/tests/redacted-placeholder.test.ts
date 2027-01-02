import { describe, expect, test } from '../../test-support/testing.ts'

import { redact } from '../patterns'

// The marker and the secret name are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const name = j('pass', 'word')
const marker = j('[RED', 'ACTED]')
const visible = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })

describe('a bracketed redaction marker is not a secret (secrets-shield-core#12)', () => {
  test('the marker as a quoted, JSON or escaped-JSON value stays visible', () => {
    visible(j(name, ': "', marker, '"'))
    visible(j(name, ' = "', marker.toLowerCase(), '"'))
    visible(j('{"', name, '": "', marker, '"}'))
    visible(j('{\\"', name, '\\": \\"', marker, '\\"}'))
  })
  test('a value that holds more than the marker is hidden', () => {
    for (const value of [j(marker, 'abc'), j('abc', marker)]) {
      expect(redact(j(name, ': "', value, '"'))).toEqual({ text: j(name, ': "[JANITOR-REDACTED:assignment]"'), hits: { assignment: 1 } })
    }
  })
})
