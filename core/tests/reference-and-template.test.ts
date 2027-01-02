import { describe, expect, test } from '../../test-support/testing.ts'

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

// WHY these are pinned (secrets-shield-core#14 and #15): the exemptions of v0.3.0 let a real password shaped like a constant or a template stay visible.
// #14 is now narrowly exempt (isConstantReference in core/patterns.ts): a bare CONSTANT_NAME under the credentials.json key with a trailing comma stays visible; every other #14 case stays hidden. #15 stays hidden: the owner ruled that the library hides everything that the copy of the first consumer hides.
describe('known false positives that stay', () => {
  test('#14 left: a bare CONSTANT_NAME under the credentials.json key with a trailing comma stays visible', () => {
    visible(j('    "', creds, '.json": EMPTY_JSON_OBJECT,'))
  })
  test('no trailing comma: the same value is hidden', () => {
    hiddenAs(j('    "', creds, '.json": EMPTY_JSON_OBJECT'), j('    "', creds, '.json": ', MARK))
  })
  test('other key: a CONSTANT_NAME under the token key is hidden', () => {
    hiddenAs(j('    "', tok, '": EMPTY_JSON_OBJECT,'), j('    "', tok, '": ', MARK, ','))
  })
  // WHY visible: an unquoted plain word of under 16 characters with no digit never looks like a secret (looksSecret), so this is not the #14 exemption; it pins that the exemption is not what keeps it visible.
  test('no underscore: a plain uppercase word stays visible because it does not look like a secret', () => {
    visible(j('    "', creds, '.json": EMPTY,'))
  })
  test('lowercase value: the same shape in lowercase is hidden', () => {
    hiddenAs(j('    "', creds, '.json": empty_json_object,'), j('    "', creds, '.json": ', MARK, ','))
  })
  test('a long constant with digits is hidden', () => {
    hiddenAs(j('    "', creds, '.json": EMPTY_JSON_OBJECT_WITH_DIGITS_1234567890,'), j('    "', creds, '.json": ', MARK, ','))
  })
  test('quoted value is hidden', () => {
    hiddenAs(j('    "', creds, '.json": "EMPTY_JSON_OBJECT",'), j('    "', creds, '.json": "', MARK, '",'))
  })
  test('#15 case 1: a lock id built from runtime parts is hidden', () => {
    hiddenAs(j('const ', tok, ' = `${process.pid}-${now}-${Math.random().toString(36).slice(2)}`;'), j('const ', tok, ' = `', MARK, '`;'))
  })
  test('#15 case 2: a plain marker word under the key secret is hidden', () => {
    hiddenAs(j('  ', sec, ": 'PRIVATE-README-SENTINEL',"), j('  ', sec, ": '", MARK, "',"))
  })
})

// WHY these lengths: isConstantReference exempts a value only up to 24 characters. The cap is taken from the one known instance,
// EMPTY_JSON_OBJECT (17 characters), plus a margin of 7; there is no corpus of such references, so 23 and 24 sit inside the cap and 25 just past it.
describe('the #14 exemption stops at 24 characters', () => {
  // An all-uppercase name of exactly n characters, letters only plus one underscore.
  const constOf = (n: number) => 'A'.repeat(n - 4) + '_' + 'A'.repeat(3)
  const key = j('    "', creds, '.json": ')
  for (const n of [23, 24]) {
    test('a ' + n + '-character constant with a trailing comma stays visible', () => {
      expect(constOf(n).length).toBe(n)
      visible(j(key, constOf(n), ','))
    })
    test('a ' + n + '-character constant quoted is hidden', () => {
      hiddenAs(j(key, '"', constOf(n), '",'), j(key, '"', MARK, '",'))
    })
    test('a ' + n + '-character constant with no trailing comma is hidden', () => {
      hiddenAs(j(key, constOf(n)), j(key, MARK))
    })
  }
  test('a 25-character constant with a trailing comma is hidden', () => {
    expect(constOf(25).length).toBe(25)
    hiddenAs(j(key, constOf(25), ','), j(key, MARK, ','))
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
