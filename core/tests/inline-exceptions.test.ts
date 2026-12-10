import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../patterns'

// Names and values are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const value = j('Zq7', 'vRw2', 'mXk9')
const label = j('PA', 'SS')
const creds = j('creden', 'tials')
const tok = j('tok', 'en')
const visible = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })
const hidden = (text: string) => expect({ text, left: redact(text).text.includes(value) }).toEqual({ text, left: false })

describe('mid-line shapes that are code or prose, not secrets (secrets-shield-core#7)', () => {
  test('the verdict label PASS with a colon is left, PASS with an equals sign is hidden', () => {
    visible(j('mark = {', label, ': "', label, '", FAIL: "FAIL"}'))
    visible(j('then ', label, ': `_npmUser` is set'))
    hidden(j('docker run -e ', label, '=', value, ' app'))
  })
  test('the three words of the fetch credentials option are left, another value is hidden', () => {
    for (const mode of ['include', 'omit', 'same-origin']) visible(j('fetch(url, {', creds, ': "', mode, '"})'))
    hidden(j('fetch(url, {', creds, ': "', value, '"})'))
  })
  test('an optional type name is left, and so are its copies', () => {
    const type = 'CKServerChangeToken?'
    visible(j('func cache(_ ', tok, ': ', type, ', id: Int)\nvar next: ', type, ' = nil'))
    hidden(j('run ', tok, ': ', value, '? now'))
  })
  test('a backticked file name, version or template is left, another backticked value is hidden', () => {
    for (const code of ['check.py', '6.1.1', '8.0', '--ss-${string}']) visible(j('see ', tok, ': `', code, '` here'))
    hidden(j('see ', tok, ': `', value, '` here'))
  })
  test('KNOWN MISS inline-code-shape: a mid-line secret shaped like a label, an optional type or a dotted version is not hidden', () => {
    visible(j('then ', label, ': ', value, ' is set'))
    visible(j('run ', tok, ': ', 'CorrectHorse', '? now'))
    visible(j('see ', tok, ': `', '2024.1207', '` here'))
    hidden(j(label, ': ', value))
  })
})
