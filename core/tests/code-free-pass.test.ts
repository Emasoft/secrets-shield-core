// WHY this file exists: a secret split by a terminal code, or sitting right after one, must still be hidden, and every code must stay in
// the output (TRDD-Z5T7IXAW, DESIGN 2026-12-19). These tests are written before the feature, so they fail until it is built.
// The fakes are assembled at run time from short pieces, so no secret-shaped literal is written in this file.
import { describe, expect, test } from '../../test-support/testing.ts'

import { countOf, mark, redact, redactJsonLine, redactText } from '../patterns'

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

// WHY (BAIL DEFECTS found 2026-12-19, TRDD-Z5T7IXAW C and D): a cut token glued to a second secret the first pass also missed gives two new marks with nothing between them, so
// newSpans bails (a later copy of the second mark text does not change that). The pass used to be dropped and both secrets stayed visible; hideFoundAcrossCodes now hides the values
// the code-free pass found in the raw text. Two glued github tokens leak the second token without any code too (a rule defect, not a code one): that case is a KNOWN DEFECT in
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

// WHY (TRDD-Z5T7IXAW, hideFoundAcrossCodes): an earlier fallback built a regex with a code group between every character of the value and threw 'regular expression too large' on a 26 KB
// private key (probed 2026-12-19); redact must never throw. The body is about 26 KB of 64-character lines, each line distinct, generated at run time from a seeded counter.
describe('a PEM-sized private key in the fallback', () => {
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
