// Two secrets with nothing but a terminal code between them, each cut by a code itself, in a JSON line read by redactText. 0.5.0-rc6 to rc8 showed nearly all of the second one, which v0.4.0 hid: the reading without codes took its first letter for the end of the first secret.
import { describe, expect, test } from 'claude-code/testing'

import { redact, redactText } from '../patterns'

const ESC = String.fromCharCode(27)
const hex = '9f3a7c1e5b2d8f60a4c7e913d6b8f205'
const alnum = 'Zq7Lm4Rt9Wx2kVb8Nc3Ys6Hd1Jf5Gp0TaEu4'
const COLOUR = `${ESC}[01;31m${ESC}[K`
const OTHERS = [`${ESC}(B`, '\\u001b[31m', '\\e[m', '\\x1b[0m', '\\033[1;31m']
const cut = (secret: string, at: number, code: string): string => secret.slice(0, at) + code + secret.slice(at)
/** The content of a tool result after redactText read the row that holds it as one line of JSON. */
const inRow = (content: string): string => JSON.parse(redactText(JSON.stringify({ message: { content: [{ type: 'tool_result', content }] } })).text).message.content[0].content
/** The longest run of `secret` that `text` shows once its codes are gone. */
const shown = (text: string, secret: string): number => {
  let plain = text.split(ESC).join('\\e')
  for (const code of [COLOUR, ...OTHERS]) plain = plain.split(code.split(ESC).join('\\e')).join('')
  let longest = 0
  for (let i = 0; i < secret.length; i++) while (i + longest < secret.length && plain.includes(secret.slice(i, i + longest + 1))) longest++
  return longest
}

describe('two secrets glued together by a terminal code, each cut by one', () => {
  test('the second of two provider tokens is hidden', () => {
    const first = ['dop', '_v1_', hex, hex].join('')
    const second = ['doo', '_v1_', hex.split('').reverse().join(''), hex].join('')
    for (const between of OTHERS) for (const inside of OTHERS) for (const at of [12, 40, 66]) {
      const out = inRow(`see ${cut(first, 78 - at, COLOUR)}${between}${cut(second, at, inside)} end`)
      expect([between, inside, at, shown(out, second) < 8]).toEqual([between, inside, at, true])
    }
  })

  test('the password of a URL whose scheme is the rest of a token is hidden', () => {
    // Longer than the rule of that token allows, so no mark stands before the `://`.
    const token = ['npm', '_', 'aBcDe', alnum].join('')
    const password = ['Kx4', 'Pw9', 'Rz2', 'Tq7', 'Lm5', 'B'].join('')
    for (const code of ['\\033[1;31m', '\\x1b[0m', `${ESC}(B`]) for (const inside of OTHERS) for (const at of [6, 9, 12]) {
      const text = `see ${cut(token, at, code)}://admin:${cut(password, 7, inside)}@db.example.com/app end`
      for (const out of [inRow(text), redact(text).text]) expect([code, inside, at, shown(out, password) < 8]).toEqual([code, inside, at, true])
    }
  })
})
