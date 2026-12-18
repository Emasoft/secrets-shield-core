import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../patterns'

// Names and values are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const MARK = '[JANITOR-REDACTED:assignment]'
const tok = j('tok', 'en')
const sec = j('sec', 'ret')
const creds = j('creden', 'tials')
const value = j('Zq7', 'vRw2', 'mXk9')
const visible = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })
const hiddenAs = (text: string, expected: string) => expect(redact(text)).toEqual({ text: expected, hits: { assignment: 1 } })

// WHY these are pinned as hidden (secrets-shield-core#14 and #15): the exemptions of v0.3.0 let a real password shaped like a constant or a template stay visible.
// The owner ruled that the library hides everything the janitor's copy hides, so these known false positives are accepted.
describe('known false positives that stay', () => {
  test('#14: a CONSTANT_NAME dict entry under a secret key is hidden', () => {
    hiddenAs(j('    "', creds, '.json": EMPTY_JSON_OBJECT,'), j('    "', creds, '.json": ', MARK, ','))
  })
  test('#15 case 1: a lock id built from runtime parts is hidden', () => {
    hiddenAs(j('const ', tok, ' = `${process.pid}-${now}-${Math.random().toString(36).slice(2)}`;'), j('const ', tok, ' = `', MARK, '`;'))
  })
  test('#15 case 2: a plain marker word under the key secret is hidden', () => {
    hiddenAs(j('  ', sec, ": 'PRIVATE-README-SENTINEL',"), j('  ', sec, ": '", MARK, "',"))
  })
})

describe('a ${...} interpolation after a secret name is not a value (mid-line pass, found by the corpus comparison)', () => {
  const name = j('access_', tok)
  test('the dollar sign and the braces after the name are left', () => {
    visible(j('echo ', name, '=${next} done'))
  })
  test('a real value after the same name is still hidden', () => {
    hiddenAs(j('echo ', name, '=', value, ' done'), j('echo ', name, '=', MARK, ' done'))
  })
})
