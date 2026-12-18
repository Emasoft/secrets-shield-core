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

describe('a CONSTANT_NAME value after a quoted key and before a comma is a reference (secrets-shield-core#14)', () => {
  test('the reported dict entry is left, in double and single quotes, and so is a neighbour with another key', () => {
    visible(j('    "', creds, '.json": EMPTY_JSON_OBJECT,'))
    visible(j("    '", creds, ".json': EMPTY_JSON_OBJECT,"))
    visible('    "payload.json": EMPTY_JSON_OBJECT,')
  })
  test('a quoted literal under the same key is hidden', () => {
    hiddenAs(j('    "', creds, '.json": "', value, '",'), j('    "', creds, '.json": "', MARK, '",'))
  })
  test('the same constant name with no comma (a YAML or .env line) is hidden', () => {
    hiddenAs(j('"', creds, '.json": EMPTY_JSON_OBJECT'), j('"', creds, '.json": ', MARK))
    hiddenAs(j(sec, ': MY_REAL_PASSWORD'), j(sec, ': ', MARK))
  })
  test('a value with a digit or a lower-case letter is not a constant reference and is hidden', () => {
    hiddenAs(j('"', creds, '.json": ', value, ','), j('"', creds, '.json": ', MARK, ','))
    hiddenAs(j('"', creds, '.json": EMPTY_JSON_9,'), j('"', creds, '.json": ', MARK, ','))
  })
})

describe('a backtick string made only of runtime parts is not a secret (secrets-shield-core#15, case 1)', () => {
  test('the reported lock id is left', () => {
    visible(j('const ', tok, ' = `${process.pid}-${now}-${Math.random().toString(36).slice(2)}`;'))
  })
  test('a literal beside a part keeps the whole value hidden', () => {
    hiddenAs(j('const ', tok, ' = `${a}-', value, '`;'), j('const ', tok, ' = `', MARK, '`;'))
    hiddenAs(j('const ', tok, ' = `', value, '-${a}`;'), j('const ', tok, ' = `', MARK, '`;'))
  })
  test('a quoted literal inside a part keeps the value hidden', () => {
    hiddenAs(j('const ', tok, ' = `${"', value, '"}`;'), j('const ', tok, ' = `', MARK, '`;'))
  })
})

describe('known false positive that stays (secrets-shield-core#15, case 2)', () => {
  test('a plain marker word under the key secret is hidden: its shape is the shape of a password', () => {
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

describe('the two exemptions stay narrow (v0.3.1)', () => {
  const constant = ['EMPTY', 'JSON', 'OBJECT'].join('_')
  test('a constant under a secret key name is hidden, a dotted name included', () => {
    for (const key of [j('tok', 'en'), j('pass', 'word'), j('sec', 'ret'), j('api', '_key'), j('db.pass', 'word')]) {
      hiddenAs(j('"', key, '": ', constant, ','), j('"', key, '": ', MARK, ','))
    }
  })
  test('a template part that is a bare identifier with a digit keeps the value hidden', () => {
    const lead = j('pass', 'word = `')
    hiddenAs(j(lead, '${', value, '}-${b}`'), j(lead, MARK, '`'))
  })

  test('a constant under a file-name key other than credentials.json is hidden', () => {
    const key = j('sec', 'ret.json')
    hiddenAs(j('"', key, '": ', constant, ','), j('"', key, '": ', MARK, ','))
  })
  test('a digit-free pasted word beside another part keeps the value hidden', () => {
    const lead = j('pass', 'word = `')
    hiddenAs(j(lead, '${', j('Zqkp', 'mXvlt'), '}-${b}`'), j(lead, MARK, '`'))
  })

  test('a part that starts with a digit or holds punctuation keeps the value hidden', () => {
    const lead = j('pass', 'word = `')
    for (const part of [j('9f3k', 'Qz7LmP2x'), j('Zq7k', '-P2mX'), j('Zqkp', '!mXvl'), j('Zqkp', '=mXvl')]) {
      hiddenAs(j(lead, '${', part, '}-${b}`'), j(lead, MARK, '`'))
    }
  })

  test('a called part with a value as argument, an unbalanced one or a digit-leading segment keeps the value hidden', () => {
    const lead = j('pass', 'word = `')
    for (const part of [j('a(', 'Zq7kP2mX9vLt4', ')'), j('Tr0ub4', '(dor'), j('Pass.', '9f3kQz7'), j('abc', '.'), j('f(x)', 'y')]) {
      hiddenAs(j(lead, '${', part, '}-${b}`'), j(lead, MARK, '`'))
    }
    visible(j(lead, '${Math.random().toString(36).slice(2)}-${process.pid}`'))
  })
})

describe('known misses of the template exemption', () => {
  test('KNOWN MISS runtime-template-uninspected-part: a dotted part or a word of at most 4 letters is not hidden, a longer word is', () => {
    const lead = j('pass', 'word = `')
    visible(j(lead, '${', j('Zqkp', '.mXvl'), '}-${b}`'))
    visible(j(lead, '${qzkv}-${b}`'))
    hiddenAs(j(lead, '${qzkvx}-${b}`'), j(lead, MARK, '`'))
  })
})
