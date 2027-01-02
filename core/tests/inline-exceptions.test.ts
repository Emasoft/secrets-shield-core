import { describe, expect, test } from '../../test-support/testing.ts'

import { redact } from '../patterns'

// Names and values are assembled at run time, so no line of this file reads as a secret assignment.
const j = (...parts: string[]) => parts.join('')
const value = j('Zq7', 'vRw2', 'mXk9')
const label = j('PA', 'SS')
const creds = j('creden', 'tials')
const tok = j('tok', 'en')
const visible = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })
// Exact output: only the secret is replaced, once.
const hidden = (text: string, secret = value) => expect(redact(text)).toEqual({ text: text.replace(secret, '[JANITOR-REDACTED:assignment]'), hits: { assignment: 1 } })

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
    hidden(j('run ', tok, ': ', value, '? now'), j(value, '?'))
  })
  test('a backticked file name, version or template is left, another backticked value is hidden', () => {
    for (const code of ['check.py', '6.1.1', '8.0', '--ss-${string}']) visible(j('see ', tok, ': `', code, '` here'))
    hidden(j('see ', tok, ': `', value, '` here'))
  })
  test('KNOWN MISS inline-code-shape: a mid-line secret shaped like a label, an optional type or a dotted version is not hidden', () => {
    visible(j('then ', label, ': ', value, ' is set'))
    // 16 or more letters: a shorter word is left by the value gate, with or without the exception.
    visible(j('run ', tok, ': ', 'CorrectHorseBatteryStaple', '? now'))
    visible(j('see ', tok, ': `', '2024.1207', '` here'))
    hidden(j(label, ': ', value))
  })
  test('every shape the old known defect listed is hidden, and a header inside quotes', () => {
    const key = j('API_', 'KEY')
    const word = j('pass', 'word')
    for (const text of [
      j('--', word, '=', value),
      j('--', word, ' ', value),
      j('sudo ', key, '=', value, ' node app.js'),
      j('cd app; ', key, '=', value, ' node app.js'),
      j('config: ', key.toLowerCase(), '=', value),
      j('set ', tok, '="', value, '" now'),
      j('user=bob ', word, '=', value),
      JSON.stringify({ text: j('sudo ', key, '=', value, ' node app.js') }),
      j('curl -H "X-Api-', 'Key: ', value, '" https://example.test'),
    ]) hidden(text)
  })
  test('an assignment right behind an angle bracket is hidden, and markup without a secret stays', () => {
    const name = ['pass', 'word'].join('')
    for (const text of [j('<b>', name, '=', value, '</b>'), j('<', name, '=', value, '>'), j('a <', name, ': ', value, '>'), j('echo a>', tok, '="', value, '"')]) hidden(text)
    const markup = ['<NAME>', '<b>NAME=</b>', '<Input NAME={NAME} />', 'Map<NAME:string>', 'r+="<b>NAME:"+e.pw+"</b>"', "r+='<b>NAME:'+e.pw2+'</b>'", '<NAME:Kind2Type/>', '<NAME:RequestV2 a="1">']
    for (const text of markup) visible(text.replaceAll('NAME', name))
    // A string that ends in a label: the code behind it was hidden as the value, with the name of the next secret, and that secret showed.
    for (const text of ['f("<NAME:",TOK="VALUE")', "s='<NAME=',TOK='VALUE'", 'echo ">NAME=";TOK="VALUE" run', '<NAME="abc,TOK="VALUE"']) hidden(text.replace('NAME', name).replace('TOK', tok).replace('VALUE', value))
  })
})
