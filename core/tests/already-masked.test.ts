import { describe, expect, test } from '../../test-support/testing.ts'

import { countOf, redact } from '../patterns'

// WHY this file (secrets-shield-core#17, owner ruling 2026-12-19, version A1): an assignment-like value whose mask runs are more than half of it is left as already redacted,
// and a provider-shaped token stays hidden whatever its body (owner decisions 2026-11-05). Every fake is assembled at run time from fixed parts, with fixed digits, so no
// random body can change a result, and every assertion compares booleans, so no fake is printed.
const j = (...parts: string[]) => parts.join('')
const NAME = j('api', '_key')
const ENV = NAME.toUpperCase()
const assignments = (value: string): Array<[string, string]> => [
  ['env', j(ENV, '=', value)],
  ['quoted', j(NAME, ' = "', value, '"')],
  ['json', j('{"', NAME, '": "', value, '"}')],
]
const everywhere = (value: string): Array<[string, string]> => [['prose', j('see ', value, ' end')], ...assignments(value)]
const hidden = (text: string, piece: string): boolean => {
  const done = redact(text)
  return done.text.indexOf(piece) === -1 && countOf(done.hits) > 0
}
const left = (text: string): boolean => {
  const done = redact(text)
  return done.text === text && countOf(done.hits) === 0
}
// A failing check names its case: the message reads "<label>: false" against "<label>: true".
const check = (label: string, ok: boolean): void => {
  expect(`${label}: ${ok}`).toBe(`${label}: true`)
}
const run = (char: string, n: number): string => char.repeat(n)

const BODY36 = 'aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1yY3zA5'
const GH = j('gh', 'p_', BODY36)
const SK = j('sk', '-', BODY36, 'bC7dE9fG2hJ4')
const PLAIN20 = 'Ab3dEf7hJk9mNp2qRs4t'

describe('a value masked by more than half is left; anything less, or a complete key, stays hidden (secrets-shield-core#17)', () => {
  test('full key stays hidden', () => {
    for (const [where, text] of [...everywhere(GH), ['bearer', j('Authorization: Bearer ', GH)]]) check(where, hidden(text, BODY36))
  })

  test('key with a short mask stays hidden', () => {
    const body32 = BODY36.slice(0, 32)
    for (const tail of [run('*', 4), run('x', 4)]) {
      for (const [where, text] of everywhere(j('gh', 'p_', body32, tail))) check(`${tail[0]} ${where}`, hidden(text, body32))
    }
  })

  test('key with 50 percent or more visible stays hidden', () => {
    const body20 = BODY36.slice(0, 20)
    for (const tail of [run('*', 16), run('x', 16), '\u2026']) {
      for (const [where, text] of everywhere(j('gh', 'p_', body20, tail))) check(`${tail[0]} ${where}`, hidden(text, body20))
    }
    // Exactly half (2 * mask == length) is not more than half; no provider rule reads this value, so only the share test keeps it hidden.
    for (const [where, text] of assignments(j(PLAIN20, run('*', 20)))) check(`half ${where}`, hidden(text, PLAIN20))
    for (const [where, text] of assignments(j(PLAIN20, run('*', 12)))) check(`60 percent visible ${where}`, hidden(text, PLAIN20))
  })

  test('complete key padded by a long run stays hidden', () => {
    for (const [label, value, piece] of [['gh+x', j(GH, run('x', 60)), BODY36], ['gh+*', j(GH, run('*', 60)), BODY36], ['sk+x', j(SK, run('x', 60)), BODY36]] as const) {
      for (const [where, text] of everywhere(value)) check(`${label} ${where}`, hidden(text, piece))
    }
    // A leading run glued to the key: the provider rules start at a word boundary and miss it, so only the complete-key test of alreadyMasked keeps the assignment hidden.
    for (const [label, value] of [['x+gh', j(run('x', 60), GH)], ['x+sk', j(run('x', 60), SK)]] as const) {
      for (const [where, text] of assignments(value)) check(`${label} ${where}`, hidden(text, BODY36))
    }
  })

  test('mask of 35 percent stays hidden', () => {
    const head = 'Ab3dEf7hJk9'
    for (const [where, text] of assignments(j(head, run('*', 12), 'Mn2pQr4sTu6'))) check(where, hidden(text, head))
  })

  test('value whose body holds short x runs stays hidden', () => {
    // 27 of 40 characters are x, in runs of 3: below the 4 an x run needs, so nothing counts as a mask.
    const value = j(run('xxxA', 9), 'Bc4d')
    for (const [where, text] of assignments(value)) check(where, hidden(text, value))
  })

  test('a provider token whose body is mostly x or X stays hidden (owner decisions 2026-11-05, ruling A1)', () => {
    const tokens = [j('gl', 'pat-', run('X', 20)), j('gl', 'pat-', run('x', 20)), j('pypi', '-AgE', 'IcHlwaS5vcmc', run('x', 50))]
    for (const token of tokens) {
      for (const [where, text] of everywhere(token)) check(`${token.slice(0, 5)} ${where}`, hidden(text, token))
    }
  })

  test('assignment value with stars over half is left', () => {
    for (const [where, text] of assignments(j('Ab3d', run('*', 14), 'Wq7z'))) check(where, left(text))
  })

  test('assignment value with a bullet run over half is left', () => {
    for (const [where, text] of assignments(j('Ab3d', run('\u2022', 28)))) check(where, left(text))
  })

  test('assignment value with an x run over half is left', () => {
    for (const char of ['x', 'X']) {
      for (const [where, text] of assignments(j('Ab3d', run(char, 28)))) check(`${char} ${where}`, left(text))
    }
  })

  test('assignment value with dots or an ellipsis over half is left', () => {
    for (const value of [j('Ab3d', run('.', 12)), j('Ab3d', run('\u2026', 6))]) {
      for (const [where, text] of assignments(value)) check(`${value.length} ${where}`, left(text))
    }
  })

  test('card-style X groups are left', () => {
    for (const [where, text] of assignments('XXXX-XXXX-XXXX-1234')) check(where, left(text))
  })

  test("a visible piece that could be a whole password or key stays hidden, whatever run stands beside it", () => {
    // The janitor found these in 0.5.0-rc2: a complete AWS secret or password beside a longer mask run was left visible.
    const aws = run("Qz7L/2Kd", 5)
    const secrets: Array<[string, string]> = [["aws key", aws], ["password with digits", j("hunter2", "secret9")], ["password of letters", j("Hunter", "Secret")], ["cut provider key", j("gh", "p_", "aBcDeFgH")]]
    for (const [label, secret] of secrets) {
      for (const char of ["x", "X", ".", "*", "\u2026", "\u2022"]) {
        const mask = run(char, secret.length + 10)
        for (const [side, value] of [["before", j(mask, secret)], ["after", j(secret, mask)], ["between", j(mask, secret, mask)]] as const) {
          for (const [where, text] of assignments(value)) if (!(where === "env" && label === "password of letters" && value.length < 16)) check(`${label} ${char} ${side} ${where}`, hidden(text, secret))
        }
      }
    }
  })

  test("a password made mostly of x stays hidden: a run under 8 beside other letters is no mask", () => {
    const value = "xxxxxKxxxxxxQxxxx"
    for (const [where, text] of assignments(value)) check(where, hidden(text, value))
  })

  test("a prefix up to its joiner, and letters that name a fake, are no whole secret", () => {
    for (const value of [j("sk-", "proj-", run("*", 20)), j("xoxb", run("x", 40), "_test_onlyKEYS")]) check(value.slice(0, 5), left(assignments(value)[0]![1]))
  })

  test("KNOWN MISS over-half-masked-value: a secret of 5 characters or fewer padded with a longer mask run is left visible, a longer one, one cut with an ellipsis or three dots, or one padded with other mask characters is hidden", () => {
    for (const [where, text] of assignments(j("Ab3dE", run("*", 20)))) check(`padded ${where}`, left(text))
    const secret = j("Ab3dEf7", "hJk9m")
    for (const [where, text] of assignments(j(secret, run("*", 20)))) check(`padded longer ${where}`, hidden(text, secret))
    const hiddenValues: Array<[string, string]> = [
      ['alone', secret],
      ['ellipsis', j(secret, '\u2026')],
      ['three dots', j(secret, '...')],
      ['black circles', j(secret, run('\u25cf', 20))],
      ['middle dots', j(secret, run('\u00b7', 20))],
      ['hashes', j(secret, run('#', 20))],
    ]
    for (const [label, value] of hiddenValues) {
      for (const [where, text] of assignments(value)) check(`${label} ${where}`, hidden(text, secret))
    }
  })
})

// The exact borders, found missing by changing each number of the rule in a scratch copy (2026-12-23): three such changes left every test green.
test("borders: a mask of exactly half or less hides the value, one character more leaves it, and a piece of 6 characters is judged", () => {
  const out = (value: string) => redact(["pass", "word=\"", value, "\""].join("")).text.includes(value)
  expect({ underHalf: out("Ab3dE***"), half: out("Ab3d****"), overHalf: out("Ab3d*****"), pieceOf5: out("Ab3dE" + "*".repeat(12)), pieceOf6: out("Ab3dE6" + "*".repeat(12)) }).toEqual({ underHalf: false, half: false, overHalf: true, pieceOf5: true, pieceOf6: false })
})

// A piece that is one of the fixed placeholder words is no secret beside a mask, as it is none alone. A form that takes any content is hidden beside a mask, as in v0.4.0: 0.5.0-rc4 left it, a complete key in it included.
// WHY a mask of 120: it has to be longer than every piece, or the rule never applies and the test proves nothing.
test("beside a longer mask a fixed placeholder word is left and a reference with free content is hidden", () => {
  const word = ["Summer24", "kQ7"].join("")
  const key = ["gh", "p_", "aB3dE5".repeat(6)].join("")
  const left = (value: string) => { const text = ["pass", "word=\"", value, "\""].join(""); return redact(text).text === text }
  const cases = (piece: string) => ["*", "x", "\u2022"].flatMap((char) => { const mask = char.repeat(120); return [left(mask + piece), left(piece + mask), left(mask + piece + mask)] })
  for (const piece of ["changeme", "password", "secret", "undefined", "[redacted]"]) expect({ piece, alone: left(piece), masked: cases(piece) }).toEqual({ piece, alone: true, masked: Array(9).fill(true) })
  for (const free of [word, key]) for (const form of [`<${free}>`, `$(${free})`, `\${${free}}`, `{{${free}}}`, `env(${free})`, `os.environ${free}`, `os.environ["${free}"]`, `process.env.${free}`, free]) {
    const text = (value: string) => JSON.stringify({ [["pass", "word"].join("")]: value })
    // A reference that the mask continues is one reference to its end, so it is left, as in v0.4.0: os.environ takes any content, and a run of x is a part of the name after process.env.
    const isOneReference = (value: string) => /^(?:os\.environ.*|process\.env\.\w+)$/.test(value)
    const shown = ["*", "x", "\u2022"].flatMap((char) => { const mask = char.repeat(120); return [mask + form, form + mask, mask + form + mask] }).filter((value) => !isOneReference(value) && redact(text(value)).text.includes(free))
    expect({ form: form.replace(free, ""), shown: shown.length }).toEqual({ form: form.replace(free, ""), shown: 0 })
  }
})
