// WHY this file exists: a secret split by a terminal code, or sitting right after one, must still be hidden, and every code must stay in
// the output (TRDD-Z5T7IXAW, DESIGN 2026-12-19). These tests are written before the feature, so they fail until it is built.
// The fakes are assembled at run time from short pieces, so no secret-shaped literal is written in this file.
import { describe, expect, test } from '../../test-support/testing.ts'

import { countOf, mark, redact, redactDeep, redactJsonLine, redactText } from '../patterns'

const j = (...parts: string[]) => parts.join('')
const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const COLOUR = ESC + '[31m'
const LINK_OPEN = ESC + ']8;;https://example.com/run' + BEL
const LINK_END = ESC + ']8;;' + BEL
const TOKEN = j('gh', 'p_', 'Lr3Ts8Qv1W', 'n6Yk0BxMc5', 'Jd9Fh2Gp7U', 'a4Ze6R')
const VALUE = j('Vn5hR8cQ2x', 'J7wEs4Ka1Dz')
const countEsc = (text: string): number => text.split(ESC).length - 1
const coloured = [
  'password=' + COLOUR + VALUE,
  'https://bob:' + COLOUR + VALUE + '@example.com/x',
  'Authorization: Bearer ' + COLOUR + VALUE,
]

describe('a secret cut or preceded by terminal codes is hidden, every code kept', () => {
  test('a token split by a BEL-ended link code is hidden and the link code stays', () => {
    const head = TOKEN.slice(0, 18)
    const tail = TOKEN.slice(18)
    const out = redact('run ' + head + LINK_OPEN + tail + LINK_END + ' done').text
    const visible = out.split(LINK_OPEN).join('').split(LINK_END).join('')
    expect(visible.includes(TOKEN)).toBe(false)
    expect(visible.includes(head)).toBe(false)
    expect(visible.includes(tail)).toBe(false)
    expect(out.includes(LINK_OPEN)).toBe(true)
    expect(out.includes(LINK_END)).toBe(true)
  })

  test('a password after a colour code is hidden and the colour code stays', () => {
    expect(redact(coloured[0]).text.includes(VALUE)).toBe(false)
    expect(redact(coloured[0]).text.includes(COLOUR)).toBe(true)
  })

  // WHY no colour-code expectation: the existing URL-password rule already hides the whole password span, the code inside it included (probed 2026-12-19 on redact(): the output is the url-password mark and no ESC). The secret is hidden, so the new pass has nothing to add here.
  test('a URL password after a colour code is hidden', () => {
    expect(redact(coloured[1]).text.includes(VALUE)).toBe(false)
  })

  test('a bearer value after a colour code is hidden and the colour code stays', () => {
    expect(redact(coloured[2]).text.includes(VALUE)).toBe(false)
    expect(redact(coloured[2]).text.includes(COLOUR)).toBe(true)
  })

  test('text with no escape gives exactly the output redact() gives today', () => {
    for (const line of ['all 42 tests passed in 3 s', 'wrote 4 files to the build folder', 'exit code 0']) {
      expect(redact(line).text).toBe(line)
    }
    const out = redact('password=' + VALUE).text
    expect(out.includes(VALUE)).toBe(false)
    expect(out).toBe('password=' + mark('assignment'))
  })

  test('an assignment mark already present after a colour code is not marked again, hits unchanged', () => {
    const marked = mark('assignment')
    const withCode = redact(COLOUR + marked)
    const without = redact(marked)
    expect(withCode.text).toBe(COLOUR + marked)
    expect(withCode.hits).toEqual(without.hits)
  })

  test('the empty string stays empty', () => {
    const out = redact('')
    expect(out.text).toBe('')
    expect(countOf(out.hits)).toBe(0)
  })

  test('every ESC of the password input is still in the output', () => {
    expect(countEsc(redact(coloured[0]).text)).toBe(countEsc(coloured[0]))
  })

  test('every ESC of the bearer input is still in the output', () => {
    expect(countEsc(redact(coloured[2]).text)).toBe(countEsc(coloured[2]))
  })
})

const VALUE2 = j('Pk4tW9bN3s', 'Q6mYc2Hx8Lf')
const HEAD = TOKEN.slice(0, 18)
const TAIL = TOKEN.slice(18)
const LINK_LINE = 'run ' + HEAD + LINK_OPEN + TAIL + LINK_END + ' done'
const withoutLinks = (text: string): string => text.split(LINK_OPEN).join('').split(LINK_END).join('')

describe('more cases of a secret next to terminal codes', () => {
  // WHY no ESC: the URL-password rule hides the whole password span, the colour code inside it included (probed 2026-12-19).
  test('a URL password after a colour code: neither the value nor the code is in the output', () => {
    const out = redact(coloured[1]).text
    expect(out.includes(VALUE)).toBe(false)
    expect(out.includes(ESC)).toBe(false)
  })

  test('two coloured assignment values on one line, ordinary text between them, are both hidden and both codes stay', () => {
    const line = 'a password=' + COLOUR + VALUE + ' then token=' + COLOUR + VALUE2
    const out = redact(line).text
    expect(out.includes(VALUE)).toBe(false)
    expect(out.includes(VALUE2)).toBe(false)
    expect(countEsc(out)).toBe(2)
  })

  test('a mark already present before a coloured secret: the old mark is unchanged and the coloured secret is hidden', () => {
    const line = 'password=' + mark('assignment') + ' ' + 'token=' + COLOUR + VALUE
    expect(redact(line).text).toBe('password=' + mark('assignment') + ' token=' + COLOUR + mark('assignment'))
  })

  test('a code before or inside a secret does not change the hit count', () => {
    const pairs: Array<[string, string]> = [
      ['password=' + COLOUR + VALUE, 'password=' + VALUE],
      ['Authorization: Bearer ' + COLOUR + VALUE, 'Authorization: Bearer ' + VALUE],
      [coloured[1], 'https://bob:' + VALUE + '@example.com/x'],
      [LINK_LINE, 'run ' + TOKEN + ' done'],
    ]
    for (const [withCode, plain] of pairs) expect(redact(withCode).hits).toEqual(redact(plain).hits)
  })
})

// WHY these exist: redact() hides a secret cut or preceded by a code, but redactJsonLine and redactText are separate entry points.
// Probed 2026-12-19: both left the link-split token and the coloured password visible. These pin the correct behaviour (hidden).
describe('the JSON-line and text entry points hide a secret next to terminal codes', () => {
  test('redactJsonLine hides a link-split token inside a JSON string', () => {
    const out = redactJsonLine(JSON.stringify({ text: LINK_LINE })).text
    const text = withoutLinks((JSON.parse(out) as { text: string }).text)
    expect(text.includes(TOKEN)).toBe(false)
    expect(text.includes(HEAD)).toBe(false)
    expect(text.includes(TAIL)).toBe(false)
  })

  test('redactJsonLine hides a coloured password inside a JSON string', () => {
    const out = redactJsonLine(JSON.stringify({ text: coloured[0] })).text
    expect((JSON.parse(out) as { text: string }).text.includes(VALUE)).toBe(false)
  })

  test('redactText hides a link-split token', () => {
    const text = withoutLinks(redactText(LINK_LINE).text)
    expect(text.includes(TOKEN)).toBe(false)
    expect(text.includes(HEAD)).toBe(false)
    expect(text.includes(TAIL)).toBe(false)
  })

  test('redactText hides a coloured password', () => {
    expect(redactText(coloured[0]).text.includes(VALUE)).toBe(false)
  })

  // WHY through the bridge process: op jsonl is the path jev-auto-allow uses, and in a JSON line the colour code arrives written as a backslash-u escape, not as a raw ESC.
  test('bridge op jsonl hides a password after a colour code written as an escape, and the line stays JSON', async () => {
    const line = JSON.stringify({ text: coloured[0] })
    expect(line.includes('\\u001b')).toBe(true)
    const child = Bun.spawn(['bun', import.meta.dir + '/../redact_bridge.ts'], { stdin: new Blob([JSON.stringify({ op: 'jsonl', t: line, homes: [] })]), stdout: 'pipe', stderr: 'pipe', env: { PATH: process.env.PATH } })
    const out = (JSON.parse(await new Response(child.stdout).text()) as { t: string }).t
    expect(out.includes(VALUE)).toBe(false)
    expect((JSON.parse(out) as { text: string }).text.includes(VALUE)).toBe(false)
  })
})

// WHY (TRDD-Z5T7IXAW, OPEN DEFECTS 2026-12-19 item 1): serialized text carries a colour code written as text (backslash-u001b, U001B, x1b, 033, e) with no ESC byte, and a
// password value after it stayed visible. One test per written form: the value is hidden and the written code stays in the output, in the place it had.
const BACKSLASH = String.fromCharCode(92)
const WRITTEN = ['u001b[31m', 'U001B[31m', 'x1b[31m', '033[31m', 'e[31m'].map(code => BACKSLASH + code)

describe('a password after a colour code written as text is hidden, the written code kept', () => {
  for (const code of WRITTEN) {
    test('redact hides a password after ' + JSON.stringify(code), () => {
      expect(redact('password=' + code + VALUE).text).toBe('password=' + code + mark('assignment'))
    })
  }

  test('redact hides a password after a written erase code', () => {
    const code = BACKSLASH + 'x1b[K'
    expect(redact('password=' + code + VALUE).text).toBe('password=' + code + mark('assignment'))
  })

  test('text with a backslash and no code is unchanged', () => {
    const line = 'C:' + BACKSLASH + 'edit' + BACKSLASH + 'e[1] all 42 tests passed'
    expect(redact(line).text).toBe(line)
  })

  test('redact hides a password after a written colour code with semicolon or colon parameters', () => {
    for (const params of ['01;31', '38:5:1']) {
      const code = BACKSLASH + 'e[' + params + 'm'
      expect(redact('password=' + code + VALUE).text).toBe('password=' + code + mark('assignment'))
    }
  })

  // WHY: the pass is add-only, so ordinary words and an identifier after a written code must come out unchanged (the same checks known-misses.test.ts makes with the real ESC byte).
  for (const code of WRITTEN) {
    test('ordinary text after ' + JSON.stringify(code) + ' is unchanged through redact and redactJsonLine', () => {
      for (const text of [code + 'all tests passed', 'token=' + code + 'getUserName']) {
        expect(redact(text).text).toBe(text)
        const line = JSON.stringify({ text })
        expect(redactJsonLine(line).text).toBe(line)
      }
    })
  }

  test('redactJsonLine hides a password after a written colour code that is plain text inside a JSON string, and the line stays JSON', () => {
    const text = 'password=' + WRITTEN[0] + VALUE
    const line = JSON.stringify({ text })
    expect(line.includes(BACKSLASH + BACKSLASH + 'u001b')).toBe(true)
    const out = redactJsonLine(line).text
    expect(out.includes(VALUE)).toBe(false)
    expect((JSON.parse(out) as { text: string }).text).toBe('password=' + WRITTEN[0] + mark('assignment'))
  })
})

// WHY (TRDD-Z5T7IXAW, ISSUE 18 SPEC 2026-12-19): jev-auto-allow measured that the charset switch ESC ( B (tput sgr0 in xterm), alone or followed by ESC [ m,
// left a token visible. The B glued to the token, so no word boundary was left. In a JSON line the ESC arrives written as a backslash-u escape.
const SGR0_CASES: Array<[string, string]> = [
  ['ESC ( B', ESC + '(B'],
  ['ESC ( B ESC [ m', ESC + '(B' + ESC + '[m'],
]

describe('a token after the charset switch ESC ( B is hidden, the switch kept', () => {
  for (const [name, code] of SGR0_CASES) {
    test('redact hides a token after ' + name + ', every ESC kept, hits as without the code', () => {
      const input = 'run ' + code + TOKEN + ' done'
      const out = redact(input)
      expect(out.text.includes(TOKEN)).toBe(false)
      expect(out.text.startsWith('run ' + code)).toBe(true)
      expect(countEsc(out.text)).toBe(countEsc(input))
      expect(out.hits).toEqual(redact('run ' + TOKEN + ' done').hits)
    })

    test('redactJsonLine hides a token after ' + name + ' written as a backslash-u escape, and the line stays JSON', () => {
      const line = JSON.stringify({ text: 'run ' + code + TOKEN + ' done' })
      expect(line.includes('\\u001b(B')).toBe(true)
      const out = redactJsonLine(line).text
      expect(out.includes(TOKEN)).toBe(false)
      const text = (JSON.parse(out) as { text: string }).text
      expect(text.includes(TOKEN)).toBe(false)
      expect(text.startsWith('run ' + code)).toBe(true)
    })
  }

  test('control: the same token with no code is hidden', () => {
    expect(redact('run ' + TOKEN + ' done').text.includes(TOKEN)).toBe(false)
  })

  // WHY: a (B without ESC is ordinary text; the pass must leave it exactly as it was.
  for (const text of ['(B)', 'x(B)y', 'see note (B) and (B)ravo']) {
    test('ordinary text ' + JSON.stringify(text) + ' without ESC is unchanged through redact and redactJsonLine', () => {
      expect(redact(text).text).toBe(text)
      const line = JSON.stringify({ text })
      expect(redactJsonLine(line).text).toBe(line)
    })
  }
})

// WHY (TRDD-Z5T7IXAW, newSpans after e2d8f4d): an empty piece before a mark ends the new span at the next copy of that mark text in the code-free text. These pin a cut token glued to
// old marks, also when the same mark text occurs earlier or later in the line (probed 2026-12-19: the glued mark is the first copy after the span start, so only the token is replaced).
const GH = mark('github-token')
const PK = mark('private-key')
const CUT = j('gh', 'p_', 'Wb4Xc8Ny2Pz', '6Qm1Rk5St9Hv', '3Jd7Fg0Lh4Ka8E')
const KEY_BODY = j('MIIEpAIBAAKCAQEA', 'wq9Zt3Lm8Kd2Xc7Rt4Wb6Nv1Hy5Pj0Qs')
const keyBlock = (header: string): string => j('-----BEGIN ', header, '-----') + '\n' + KEY_BODY + '\n' + j('-----END ', 'RSA PRIVATE KEY', '-----')
const cutByColour = (token: string): string => token.slice(0, 18) + COLOUR + token.slice(18)
// WHY slice(4, 18) too: when two tokens are glued the rule can take the ghp of the second one, so the whole second token is absent while its body still shows.
const expectHidden = (out: string, token: string): void => {
  const visible = out.split(COLOUR).join('')
  for (const piece of [token, token.slice(0, 18), token.slice(18), token.slice(4, 18)]) expect(visible.includes(piece)).toBe(false)
}

describe('a token cut by a colour code and glued to old marks is hidden, the marks kept', () => {
  test('glued before a private key block the first pass hides', () => {
    const out = redact('run ' + cutByColour(CUT) + keyBlock('RSA PRIVATE KEY') + ' end')
    expectHidden(out.text, CUT)
    expect(out.text.includes(KEY_BODY)).toBe(false)
    expect(out.text).toBe('run ' + GH + COLOUR + PK + ' end')
    expect(out.hits).toEqual({ 'private-key': 1, 'github-token': 1 })
  })

  test('glued before a private-key mark already in the text', () => {
    const out = redact('run ' + cutByColour(CUT) + PK + ' end')
    expectHidden(out.text, CUT)
    expect(out.text).toBe('run ' + GH + COLOUR + PK + ' end')
    expect(out.hits).toEqual({ 'github-token': 1 })
  })

  test('glued to a github-token mark whose text also occurs earlier in the line: only the token is replaced', () => {
    const out = redact('a ' + GH + ' ' + cutByColour(CUT) + GH + ' end')
    expectHidden(out.text, CUT)
    expect(out.text).toBe('a ' + GH + ' ' + GH + COLOUR + GH + ' end')
  })

  test('glued to a github-token mark whose text also occurs later in the line: only the token is replaced', () => {
    const out = redact('a ' + cutByColour(CUT) + GH + ' x ' + GH + ' end')
    expectHidden(out.text, CUT)
    expect(out.text).toBe('a ' + GH + COLOUR + GH + ' x ' + GH + ' end')
  })

  test('glued to two old marks, private-key then github-token', () => {
    const out = redact('run ' + cutByColour(CUT) + PK + GH + ' end')
    expectHidden(out.text, CUT)
    expect(out.text).toBe('run ' + GH + COLOUR + PK + GH + ' end')
  })

  test('glued to two old github-token marks', () => {
    const out = redact('run ' + cutByColour(CUT) + GH + GH + ' end')
    expectHidden(out.text, CUT)
    expect(out.text).toBe('run ' + GH + COLOUR + GH + GH + ' end')
  })

  test('the same lines with ordinary words in place of the token are unchanged, no hits', () => {
    const words = 'hello' + COLOUR + 'world'
    for (const line of ['run ' + words + PK + ' end', 'a ' + GH + ' ' + words + GH + ' end', 'a ' + words + GH + ' x ' + GH + ' end', 'run ' + words + PK + GH + ' end', 'run ' + words + GH + GH + ' end']) {
      const out = redact(line)
      expect(out.text).toBe(line)
      expect(countOf(out.hits)).toBe(0)
    }
  })
})

// WHY (BAIL DEFECTS found 2026-12-19, TRDD-Z5T7IXAW C and D): a cut token glued to a second secret that a code cuts too gives two new marks with nothing between them. The place of each could not be worked out
// then, and both secrets stayed visible. Two glued github tokens leak the second token without any code too (a rule defect, not a code one): that case is a KNOWN DEFECT in
// known-misses.test.ts (glued-ghp-tokens), not here.
describe('a cut token glued to a second secret the first pass missed', () => {
  test('glued to a private key block cut by a colour code: both are hidden', () => {
    const out = redact('a ' + cutByColour(CUT) + keyBlock('RSA PRI' + COLOUR + 'VATE KEY') + ' end').text
    expectHidden(out, CUT)
    expect(out.includes(KEY_BODY)).toBe(false)
  })

  test('glued to a private key block cut by a colour code, a private-key mark later in the line: both are hidden, the later mark kept', () => {
    const out = redact('a ' + cutByColour(CUT) + keyBlock('RSA PRI' + COLOUR + 'VATE KEY') + ' x ' + PK + ' end').text
    expectHidden(out, CUT)
    expect(out.includes(KEY_BODY)).toBe(false)
    expect(out.endsWith(' x ' + PK + ' end')).toBe(true)
  })
})

// WHY (TRDD-Z5T7IXAW): an earlier version built a regex with a code group between every character of the value and threw 'regular expression too large' on a 26 KB
// private key (probed 2026-12-19); redact must never throw. The body is about 26 KB of 64-character lines, each line distinct, generated at run time from a seeded counter.
describe('a PEM-sized private key glued to a cut token', () => {
  const B64 = j('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789+/')
  const line64 = (seed: number): string => {
    let s = seed >>> 0
    let out = ''
    for (let i = 0; i < 64; i++) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0
      out += B64[(s >>> 16) % B64.length]
    }
    return out
  }
  const BIG_BODY = Array.from({ length: 410 }, (_, i) => line64(i + 1)).join('\n')
  const bigBlock = j('-----BEGIN ', 'RSA PRI') + COLOUR + j('VATE KEY', '-----') + '\n' + BIG_BODY + '\n' + j('-----END ', 'RSA PRIVATE KEY', '-----')

  test('a 26 KB key cut by a colour code, a cut token glued before it: no throw, both hidden, every ESC kept', () => {
    const input = 'a ' + cutByColour(CUT) + bigBlock + ' end'
    expect(BIG_BODY.length).toBeGreaterThan(26000)
    let out = ''
    expect(() => { out = redact(input).text }).not.toThrow()
    expectHidden(out, CUT)
    expect(out.includes(BIG_BODY)).toBe(false)
    expect(BIG_BODY.split('\n').filter(line => out.includes(line))).toEqual([])
    expect(countEsc(out)).toBe(countEsc(input))
  })
})

// WHY (TRDD-3NELS1QH): the first piece of a token cut late matches its rule alone. It was hidden on its own, and the rest of the token stayed visible behind the code: grep --color puts one around each match.
// v0.4.0 left a piece of a github token at 11 of 39 places and of an openai project key at 28 of 55.
describe('a secret cut at any place is hidden whole', () => {
  const BODY = j('Tg5Kd8Wn2', 'Xb7Rq4Hs9', 'Vc3Mf6Zj1', 'Lp8Yt5Nw2', 'Gk7Bd4Qx9', 'Sr6Hv')
  const secrets: Array<[string, string, string]> = [
    ['github-token', j('gh', 'p_'), BODY.slice(0, 36)],
    ['openai-key', j('sk-', 'proj-'), BODY.slice(0, 48)],
    ['anthropic-key', j('sk-', 'ant-', 'api03-'), BODY.slice(0, 48)],
    ['slack-token', j('xo', 'xb-', '1234567890-', '1234567890-'), BODY.slice(0, 24)],
    ['bearer-token', 'Authorization: Bearer ', BODY.slice(0, 40)],
    ['npm-token', j('np', 'm_'), BODY.slice(0, 36)],
  ]
  const grep: [string, string] = [ESC + '[01;31m' + ESC + '[K', ESC + '[m' + ESC + '[K']
  const pieces = (text: string, body: string): boolean => Array.from({ length: body.length - 5 }, (_, i) => body.slice(i, i + 6)).some(piece => text.includes(piece))
  const readers: Record<string, (text: string) => string> = {
    redact: text => redact(text).text,
    redactText: text => redactText(text).text,
    redactDeep: text => JSON.stringify(redactDeep({ out: text }).value),
    redactJsonLine: text => redactJsonLine(JSON.stringify({ out: text })).text,
    'redactText on a JSON line': text => redactText(JSON.stringify({ out: text })).text,
    'redactText on a JSON line inside a JSON line': text => redactText(JSON.stringify({ outer: JSON.stringify({ out: text }) })).text,
  }

  for (const [kind, prefix, body] of secrets) {
    test(`${kind}: one code, one mark, the hit count of the uncut secret, at every place`, () => {
      const secret = prefix + body
      const plain = redact(`x ${secret} end`)
      expect(plain.hits).toEqual({ [kind]: 1 })
      for (let i = 1; i < secret.length; i++) {
        const out = redact(`x ${secret.slice(0, i)}${COLOUR}${secret.slice(i)} end`)
        expect(out.text.split(COLOUR).join('')).toBe(plain.text)
        expect(countEsc(out.text)).toBe(1)
        expect(out.hits).toEqual(plain.hits)
      }
    })
  }

  for (const [name, read] of Object.entries(readers)) {
    test(`${name}: a match of grep --color, a link and a charset switch inside the secret leave no piece of it`, () => {
      for (const [, prefix, body] of secrets) {
        for (const i of [6, 14, 20, body.length - 6]) {
          const [a, b, c] = [body.slice(0, i), body.slice(i, i + 4), body.slice(i + 4)]
          for (const [open, close] of [grep, [LINK_OPEN, LINK_END], [ESC + '(B', ESC + '[0m']]) expect(pieces(read(`x ${prefix}${a}${open}${b}${close}${c} end`), body)).toBe(false)
        }
      }
    })
  }

  test('a cut value that is not propagated is hidden too when two other secrets touch', () => {
    // Letters only: propagates() refuses such a value, so it was hidden only where the places of all marks could be worked out.
    const letters = j('gh', 'p_', 'KdWnXbRqHsVc', 'MfZjLpYtNwGk', 'BdQxSrHvTgPl')
    const touching = cutByColour(CUT) + keyBlock('RSA PRI' + COLOUR + 'VATE KEY')
    for (const text of [`${touching}\nlog ${cutByColour(letters)} end`, `log ${cutByColour(letters)} end\n${touching}`]) {
      const out = redact(text).text
      expectHidden(out, letters)
      expectHidden(out, CUT)
      expect(out.includes(KEY_BODY)).toBe(false)
    }
  })

  test('two tokens with only a code between them are both hidden, each with its mark', () => {
    const [a, b] = [j('gh', 'p_') + BODY.slice(0, 36), j('sk-', 'proj-') + BODY.slice(4, 44)]
    expect(redact(`x ${a}${COLOUR}${b} end`)).toEqual({ text: `x ${GH}${COLOUR}${mark('openai-key')} end`, hits: { 'github-token': 1, 'openai-key': 1 } })
  })

  test('a cut token and a whole one with only a code between them are both hidden, each with its mark', () => {
    const whole = j('sk-', 'proj-') + BODY.slice(4, 44)
    expect(redact(`x ${cutByColour(CUT)}${COLOUR}${whole} end`)).toEqual({ text: `x ${GH}${COLOUR}${COLOUR}${mark('openai-key')} end`, hits: { 'github-token': 1, 'openai-key': 1 } })
  })

  test('each code stays in its place beside a mark, an old one or a new one', () => {
    const cut = cutByColour(CUT)
    expect(redact(`x ${keyBlock('RSA PRIVATE KEY')}${LINK_END}${cut} end`).text).toBe(`x ${PK}${LINK_END}${GH}${COLOUR} end`)
    expect(redact(`x ${PK}${LINK_END}${cut} end`).text).toBe(`x ${PK}${LINK_END}${GH}${COLOUR} end`)
    expect(redact(`x ${PK}${LINK_END}-${cut} end`).text).toBe(`x ${PK}${LINK_END}-${GH}${COLOUR} end`)
  })

  test('the password of a URL that follows a token with nothing between them is hidden, with a code in the token or without', () => {
    const [password, url] = [BODY.slice(9, 25), (secret: string): string => `https://ann:${secret}@h.example/x`]
    for (const [kind, prefix, body] of secrets) {
      const secret = prefix + body
      // An npm token has a fixed length: with letters right after it, it is no token for any rule.
      if (kind === 'npm-token') continue
      const plain = `x ${kind === 'bearer-token' ? prefix : ''}${mark(kind)}://ann:${mark('url-password')}@h.example/x`
      expect(redact(`x ${secret}${url(password)}`).text).toBe(plain)
      expect(redact(`x ${secret.slice(0, 24)}${COLOUR}${secret.slice(24)}${url(password)}`).text.split(COLOUR).join('')).toBe(plain)
    }
  })

  test('a mark in brackets or a word in front of :// is no scheme', () => {
    for (const line of [`[${GH}]://ann:word@h`, '[x]://ann:word1234@h', `${GH} ://ann:word1234@h`]) expect(redact(line).text).toBe(line)
  })

  test('two tokens with a code between them, the second cut early: both are hidden', () => {
    const second = j('sk-', 'proj-') + BODY.slice(4, 44)
    expect(redact(`x ${CUT}${COLOUR}${second.slice(0, 11)}${ESC}[0m${second.slice(11)} end`)).toEqual({ text: `x ${GH}${COLOUR}${mark('openai-key')}${ESC}[0m end`, hits: { 'github-token': 1, 'openai-key': 1 } })
  })

  test('the rest of a value that the plain reading ends at a written code is hidden without a second mark or count', () => {
    const code = `${String.fromCharCode(92)}u001b[1m`
    expect(redact(`sshpass -p ${BODY.slice(0, 4)}${code}${BODY.slice(4, 14)} ssh h`)).toEqual({ text: `sshpass -p ${mark('assignment')}${code} ssh h`, hits: { assignment: 1 } })
  })

  test('a piece that looks like a token of its own behind a code gets no mark beside the one of the whole value', () => {
    expect(redact(`Authorization: Bearer ${BODY.slice(0, 6)}${COLOUR}${CUT} end`)).toEqual({ text: `Authorization: Bearer ${mark('bearer-token')}${COLOUR} end`, hits: { 'bearer-token': 1 } })
  })

  test('secrets behind a word or another secret with only a code between them, all cut', () => {
    const second = j('sk-', 'proj-') + BODY.slice(4, 44)
    const value = BODY.slice(2, 24)
    const cut = (text: string, at: number): string => `${text.slice(0, at)}${ESC}(B${text.slice(at)}`
    const [gh, sk] = [mark('github-token'), mark('openai-key')]
    // Each token cut late (its first piece matches a rule alone) and early.
    for (const at of [30, 12]) {
      expect(redact(`a_b${COLOUR}${cut(second, at)} end`).text).toBe(`a_b${COLOUR}${sk}${ESC}(B end`)
      for (const first of [30, 12]) expect(redact(`${cut(CUT, first)}${COLOUR}${cut(second, at)} end`)).toEqual({ text: `${gh}${ESC}(B${COLOUR}${sk}${ESC}(B end`, hits: { 'github-token': 1, 'openai-key': 1 } })
    }
    // The name of an assignment and the scheme of a URL can be cut as well: the piece behind that code is no beginning of its own.
    expect(redact(`a_b${COLOUR}${cut('password=', 3)}${cut(value, 9)} end`).text).toBe(`a_b${COLOUR}pas${ESC}(Bsword=${mark('assignment')}${ESC}(B end`)
    // The reading with the codes hides a URL password whole, the code in it included.
    expect(redact(`a_b${COLOUR}${cut('https://', 2)}ann:${cut(value, 9)}@h end`).text).toBe(`a_b${COLOUR}ht${ESC}(Btps://ann:${mark('url-password')}@h end`)
  })

  test('a secret whose rule needs no word boundary, behind a token that would take its first letters, both cut', () => {
    const hex = Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(i * 7 + 3) % 16]).join('')
    const samples: Record<string, [string, string]> = {
      gitlab: [j('gl', 'pat-'), BODY.slice(0, 20)],
      runner: [j('GR13', '48941'), BODY.slice(0, 20)],
      'slack app': [j('xa', 'pp-', '1-A02B3-45678-'), BODY.slice(0, 30).toLowerCase()],
      digitalocean: [j('do', 'p_v1_'), hex],
      'ssh key': [j('ssh-', 'rsa '), j('AA', 'AA') + BODY.slice(0, 40)],
      'ecdsa key': [j('ecdsa-', 'sha2-nistp256 '), j('AA', 'AA') + BODY.slice(0, 40)],
      bearer: ['Bearer ', BODY.slice(0, 30)],
    }
    for (const [name, [prefix, body]] of Object.entries(samples)) {
      const secret = prefix + body
      const out = redact(`${cutByColour(CUT)}${COLOUR}${secret.slice(0, 4)}${ESC}(B${secret.slice(4)} end`).text
      expect({ name, shown: pieces(out, body) }).toEqual({ name, shown: false })
    }
    // A private key behind a token whose rule takes hyphens.
    const key = keyBlock(`RSA PRI${COLOUR}VATE KEY`)
    const before = j('sk-', 'proj-') + BODY.slice(0, 40)
    expect(redact(`${before.slice(0, 12)}${COLOUR}${before.slice(12)}${ESC}(B${key.slice(0, 3)}${COLOUR}${key.slice(3)} end`).text.includes(KEY_BODY)).toBe(false)
  })

  test('a URL password behind a word and a code, and a tool password behind a token and a code, both cut', () => {
    const value = `${BODY.slice(2, 11)}${ESC}(B${BODY.slice(11, 24)}`
    expect(redact(`a_b${COLOUR}https://ann:${value}@h end`)).toEqual({ text: `a_b${COLOUR}https://ann:${mark('url-password')}${ESC}(B@h end`, hits: { 'url-password': 1 } })
    expect(redact(`${CUT}${COLOUR}sshpass -p ${value} ssh h`).hits).toEqual({ 'github-token': 1, assignment: 1 })
  })

  test('a header, a cookie, a tool or an entry that takes a password, behind a token and a code, both cut', () => {
    const body = BODY.slice(1, 25)
    const value = `${body.slice(0, 9)}${ESC}(B${body.slice(9)}`
    const contexts: Array<[string, string]> = [
      ['Cookie: session=', '; a=b'],
      ['Authorization: Basic ', ''],
      ['https://ann:', '@h/x'],
      ['password=', ''],
      ['sshpass -p ', ' ssh h'],
      ['docker login -u me -p ', ' reg'],
      ['curl -u me:', ' h'],
      ['openssl enc -aes-256-cbc -k ', ' -in f'],
      ['mysql -p', ' db'],
      ['mariadb-dump -p', ' db'],
      ['config set token ', ' end'],
      ['machine h login ann password ', ' end'],
    ]
    for (const [before, after] of contexts) {
      expect({ before, shown: pieces(redact(`x ${before}${body}${after}`).text, body) }).toEqual({ before, shown: false })
      expect({ before, shown: pieces(redact(`${cutByColour(CUT)}${COLOUR}${before}${value}${after}`).text, body) }).toEqual({ before, shown: false })
    }
  })

  test('a word behind a token with only a code between them reads as the rest of the token; with a space or a sign before it, it stays', () => {
    const reset = `${ESC}[0m`
    expect(redact(`${COLOUR}${CUT}${reset}word`).text).toBe(`${COLOUR}${GH}${reset}`)
    expect(redact(`${CUT}word`).text).toBe(GH)
    for (const next of [' word', ', word', '"', ': word', '\nword', '/word', '_word']) expect(redact(`${COLOUR}${CUT}${reset}${next}`).text).toBe(`${COLOUR}${GH}${reset}${next}`)
  })

  test('ordinary words with codes between and inside them are as they were', () => {
    for (const line of [`one${COLOUR}two: three${ESC}[0mfour`, `src${COLOUR}core/patterns.ts${ESC}[0m:12`, `a_b${COLOUR}key${ESC}[0m=value`, `v1${COLOUR}https://example.com/x${ESC}[0m`]) expect(redact(line)).toEqual({ text: line, hits: {} })
  })

  test('a tool password right after a code gets one mark', () => {
    expect(redact(`sshpass -p ${COLOUR}${BODY.slice(0, 14)} ssh h`)).toEqual({ text: `sshpass -p ${mark('assignment')} ssh h`, hits: { assignment: 1 } })
  })

  test('an old mark of the kind that a piece has is not counted', () => {
    const secret = j('sk-', 'ant-', 'api03-') + BODY.slice(0, 48)
    for (let i = 22; i < 40; i++) expect(redact(`${mark('openai-key')} x ${secret.slice(0, i)}${COLOUR}${secret.slice(i)} end`).hits).toEqual({ 'anthropic-key': 1 })
  })

  test('a copy that a code cuts is hidden when only a later string of the line gives the value away', () => {
    const value = BODY.slice(3, 21)
    const log = `seen ${value.slice(0, 9)}${COLOUR}${value.slice(9)} today`
    for (const line of [{ log, password: value }, { log, config: `a\npassword=${value}\nb` }]) {
      for (const read of [redactJsonLine, redactText]) {
        const out = JSON.parse(read(JSON.stringify(line)).text) as { log: string }
        expect(out.log).toBe(`seen ${mark('assignment')}${COLOUR} today`)
      }
    }
  })

  test('a value behind the marker that the raw pass of a JSON line put into the string is hidden', () => {
    // On its own the line shows both values in every version; behind the marker of the first one, the second one is a value of `token=`.
    const url = 'https://h.example/x?token=abc'
    const text = `password_tokens: ${url}${ESC}[0m:${url}${ESC}(B-password${COLOUR}.README.md null`
    for (const read of [redactJsonLine, redactText]) {
      const out = read(JSON.stringify({ command: text }))
      const m = mark('assignment')
      // WHY redactText hides the second address too: the reading without the codes that v0.4.0 knew takes the text behind the first code for a part of the value of `password_tokens`.
      const second = read === redactText ? m : `:https://h.example/x?token=${m}`
      expect((JSON.parse(out.text) as { command: string }).command).toBe(`password_tokens: ${m}${ESC}[0m${second}${ESC}(B${COLOUR} null`)
      // One reading finds one of them, so redactText counts the kind once.
      expect(out.hits).toEqual({ assignment: read === redactJsonLine ? 2 : 1 })
    }
  })

  test('a second run changes nothing', () => {
    for (const [, prefix, body] of secrets) {
      const once = redact(`x ${prefix}${body.slice(0, 20)}${COLOUR}${body.slice(20)}${ESC}[0m word`).text
      expect(redact(once)).toEqual({ text: once, hits: {} })
    }
  })

  test('a value that a rule ends at the ; inside a colour code is hidden whole, and no half of the code is left', () => {
    const [open, close] = grep
    const out = redact(`Cookie: session=${BODY.slice(0, 12)}${open}${BODY.slice(12, 16)}${close}${BODY.slice(16, 30)}; a=b`)
    expect(out.text).toBe(`Cookie: session=${mark('assignment')}${ESC}[K${close}; a=b`)
    expect(out.hits).toEqual({ assignment: 1 })
  })

  test('a password in the address of a link stays hidden inside the link code, with a cut secret in the same text', () => {
    const password = BODY.slice(0, 18)
    const link = (secret: string): string => `${ESC}]8;;https://u:${secret}@h/x${BEL}name${LINK_END}`
    expect(redact(`${link(password)} ${cutByColour(CUT)} end`).text).toBe(`${link(mark('url-password'))} ${GH}${COLOUR} end`)
  })

  test('words around codes stay, with a secret in the same text', () => {
    const line = `${COLOUR}all${ESC}[0m tests ${COLOUR}pas${ESC}[1msed${ESC}[0m`
    expect(redact(`${line} ${cutByColour(CUT)} ${line}`).text).toBe(`${line} ${GH}${COLOUR} ${line}`)
  })
})
