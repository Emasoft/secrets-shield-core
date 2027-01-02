import { describe, expect, test } from '../../test-support/testing.ts'

import { redact } from '../patterns'

// Fake values and secret names are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const password = j('Zq7', 'vRw2', 'mXk9')
const key = j('Ab3dEf6hIj9lMn2pQr5t', 'Uv8xYz1BcD4fGh7jKl0n')
const line = (name: string, value: string, sep = '=') => j(name, sep, value)
const hidden = (text: string, value: string) => {
  const done = redact(text)
  expect({ text, left: done.text.includes(value) }).toEqual({ text, left: false })
  expect(done.hits).toEqual({ assignment: 1 })
}
const visible = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })

describe('secret names with no separator, and bare session names (secrets-shield-core#7)', () => {
  test('a name that ends in password, passwd or passphrase with nothing before the word is hidden', () => {
    for (const name of [j('PGPASS', 'WORD'), j('MYSQLPASS', 'WORD'), j('newpass', 'word'), j('dbpass', 'wd'), j('gpgpass', 'phrase')]) hidden(line(name, password), password)
    hidden(j('export ', line(j('PGPASS', 'WORD'), password)), password)
  })
  test('SSHPASS and REDISCLI_AUTH are hidden in upper case only', () => {
    hidden(line(j('SSH', 'PASS'), password), password)
    hidden(line(j('REDISCLI_', 'AUTH'), password), password)
    visible(line(j('ssh', 'pass'), '1.10-1', ': '))
    visible(line(j('rediscli_', 'auth'), password))
  })
  test('a bare session name is hidden only with a long key-shaped value', () => {
    expect(key.length).toBe(40)
    for (const name of ['session', 'sessionid', 'sessid', 'SESSION']) hidden(line(name, key), key)
    for (const value of ['dev', '1', password, key.slice(0, 39), key.toLowerCase()]) visible(line('session', value))
  })
  test('a name about the secret, not the secret, stays visible', () => {
    for (const name of [j('pgpass', 'word_file'), j('newpass', 'word_url'), 'sessionId', 'session_count']) visible(line(name, password))
  })
  test('an option-like glued name is treated like the plain word: a quoted word is hidden, a bare short one is not', () => {
    // WHY the over-hide is accepted: such a name often holds a yes/no setting, but v0.2.1 already hid a quoted word under the plain secret word and under its camelCase option names, so glued names get no gate of their own.
    for (const name of [j('usepass', 'word'), j('nopass', 'word'), j('requirepass', 'word')]) {
      hidden(line(name, '"yes"', ': '), 'yes')
      visible(line(name, 'yes', ': '))
    }
  })
})
