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
  test('the second of two provider tokens is hidden', { timeoutMs: 60000 }, () => {
    const first = ['dop', '_v1_', hex, hex].join('')
    const second = ['doo', '_v1_', hex.split('').reverse().join(''), hex].join('')
    for (const between of OTHERS) for (const inside of OTHERS) for (const at of [12, 40, 66]) {
      const out = inRow(`see ${cut(first, 78 - at, COLOUR)}${between}${cut(second, at, inside)} end`)
      expect([between, inside, at, shown(out, second) < 8]).toEqual([between, inside, at, true])
    }
  })

  test('the password of a URL whose scheme is the rest of a token is hidden', { timeoutMs: 60000 }, () => {
    // Longer than the rule of that token allows, so no mark stands before the `://`.
    const token = ['npm', '_', 'aBcDe', alnum].join('')
    const password = ['Kx4', 'Pw9', 'Rz2', 'Tq7', 'Lm5', 'B'].join('')
    for (const code of ['\\033[1;31m', '\\x1b[0m', `${ESC}(B`]) for (const inside of OTHERS) for (const at of [6, 9, 12]) {
      const text = `see ${cut(token, at, code)}://admin:${cut(password, 7, inside)}@db.example.com/app end`
      for (const out of [inRow(text), redact(text).text]) expect([code, inside, at, shown(out, password) < 8]).toEqual([code, inside, at, true])
    }
  })

  // The rest of a token reads as a scheme too. With a space before it in every reading, no reading had the token whole.
  test('a token in front of a URL is hidden when a word is glued to its other end', () => {
    const [short, long] = [['gh', 'p_', alnum.slice(0, 36)].join(''), ['npm', '_', alnum.slice(0, 36)].join('')]
    for (const at of [5, 9]) {
      expect(shown(redact(`x${ESC}[m${cut(short, at, `${ESC}[m`)}://`).text.split(`${ESC}[m`).join(''), short)).toBeLessThan(8)
      expect(shown(redact(`${cut(long, at, `${ESC}[m`)}${ESC}[mhttps://`).text.split(`${ESC}[m`).join(''), long)).toBeLessThan(8)
    }
    // The same with a cookie value, whose rest is short enough for a scheme.
    const session = ['Coo', 'kie: session='].join('')
    expect(redact(`yon${COLOUR}${session}${cut(hex, 7, `${ESC}[m`)}://`).text).not.toContain(hex.slice(8))
  })

  // The end of a link is ESC and a backslash. The backslash of the next escape of the JSON was taken for it, and the line came back broken in 0.5.0-rc6 to rc8.
  test('a line of JSON stays whole when a code breaks off a link inside a secret', { timeoutMs: 60000 }, () => {
    const token = ['hf', '_', alnum].join('').slice(0, 37)
    for (const address of ['', '8;;http://a.b/c']) for (const code of [`${ESC}[0m`, `${ESC}(B`, ESC]) for (const at of [5, 17]) for (const text of [cut(token, at, `${ESC}]${address}${ESC}${code}`), `password=${cut(alnum, at, `${ESC}]${address}${ESC}${code}`)} end`]) {
      expect(() => inRow(text)).not.toThrow()
    }
    // A whole link inside the secret is still read past.
    expect(shown(inRow(cut(token, 17, `${ESC}]8;;h${ESC}\\`)), token)).toBeLessThan(8)
  })

  test('a secret around a link that a second written ESC breaks off is hidden', () => {
    const token = ['gh', 'p_', alnum.slice(0, 36)].join('')
    for (const address of ['', '8;;h']) for (const slashes of [1, 2]) {
      const esc = `${'\\'.repeat(slashes)}u001b`
      for (const [text, secret] of [[cut(token, 12, `${esc}]${address}${esc}${esc}`), token], [`password=${cut(alnum, 7, `${esc}]${address}${esc}${esc}`)}`, alnum]] as const) {
        const out = redact(text).text
        expect([address, slashes, out.includes(secret.slice(-11))]).toEqual([address, slashes, false])
      }
    }
  })

  // The letter behind the backslash that ends a link can be the first one of a secret: `\\e` and `\\ey...`.
  test('a JWT right behind a written link is hidden, and a token around a link that ends in two ESC', () => {
    const part = (text: string): string => btoa(text).split('=').join('')
    const jwt = [part('{"alg":"HS256"}'), part('{"sub":"1234567890"}'), alnum].join('.')
    const token = ['hf', '_', alnum].join('').slice(0, 37)
    for (const esc of ['\\e', '\\033', '\\x1b', '\\u001b']) {
      const behind = redact(`see ${esc}]8;;h${esc}\\${cut(jwt, 9, `${esc}(B`)} end`).text
      const around = redact(`password=${cut(token, 30, `${esc}]8;;h${esc}${esc}\\\\`)} end`).text
      expect([esc, behind.includes(jwt.slice(-20)), around.includes(token.slice(0, 20))]).toEqual([esc, false, false])
    }
  })
})
