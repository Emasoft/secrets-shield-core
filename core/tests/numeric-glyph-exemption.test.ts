import { describe, expect, test } from '../../test-support/testing.ts'

import { countOf, redact } from '../patterns'

// WHY this file (secrets-shield-core#16, filed by the janitor; owner answers 2026-12-19: variant B, a product of two operands only, the ascending eighth-block ramp included):
// an UNQUOTED secret-named value that is a small numeric constant (a grouped integer or a one-dot decimal of at most 3 significant digits, a product of two operands of at most
// 2 significant digits each, at most 9 characters) or a block-glyph bar (one or two glyphs with one change point, 2 to 64 glyphs, or the ascending eighth-block ramp repeated
// 1 to 4 times) is left. Each left case fails when its rule is removed; each hidden case fails when its bound is widened. Every fake is assembled at run time from fixed parts,
// with fixed digits, and every assertion compares booleans, so no value is printed.
const j = (...parts: string[]) => parts.join('')
const run = (char: string, n: number): string => char.repeat(n)
const ENV = j('SECRET', '_ROTATION_MS')
const YAML = j('token', '_epsilon')
const TS = j('TOKEN', '_BAR')
const PY = j('API', '_TOKEN')
const MID = j('sec', 'ret')
// The five unquoted forms of the issue: an env line, a YAML pair, a TypeScript constant, a Python constant and a mid-line assignment.
const unquoted = (value: string): Array<[string, string]> => [
  ['env', j(ENV, '=', value)],
  ['yaml', j(YAML, ': ', value)],
  ['ts', j('const ', TS, ' = ', value, ';')],
  ['py', j(PY, ' = ', value)],
  ['mid-line', j('run x; ', MID, '=', value, ' now')],
]
const quoted = (value: string): Array<[string, string]> => [
  ['quoted env', j(ENV, '="', value, '"')],
  ['quoted ts', j('const ', TS, " = '", value, "';")],
  ['json', j('{"', YAML, '": "', value, '"}')],
]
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
  expect(j(label, ': ', String(ok))).toBe(j(label, ': true'))
}
const allLeft = (label: string, values: string[]): void => {
  values.forEach((value, i) => {
    for (const [where, text] of unquoted(value)) check(j(label, ' ', String(i), ' ', where), left(text))
  })
}
const allHidden = (label: string, values: string[], forms = unquoted): void => {
  values.forEach((value, i) => {
    for (const [where, text] of forms(value)) check(j(label, ' ', String(i), ' ', where), hidden(text, value))
  })
}

const FULL = '\u2588'
const LIGHT = '\u2591'
const MEDIUM = '\u2592'
const DARK = '\u2593'
const RAMP = j('\u2581\u2582\u2583\u2584', '\u2585\u2586\u2587\u2588')
// Braille U+2800-U+28FF: one glyph is one byte, so it is never exempt. A fixed spread of glyphs, no random.
const braille = (n: number): string => Array.from({ length: n }, (_, i) => String.fromCharCode(0x2800 + ((i * 37 + 11) % 256))).join('')
// Digits grouped by three from the right, from a fixed digit run.
const grouped = (digits: string): string => {
  const head = digits.length % 3
  const groups = head > 0 ? [digits.slice(0, head)] : []
  for (let i = head; i < digits.length; i += 3) groups.push(digits.slice(i, i + 3))
  return groups.join('_')
}

describe('a small numeric constant or a block-glyph bar under a secret name is left unquoted; anything wider stays hidden (secrets-shield-core#16)', () => {
  test('N1 a grouped integer of at most 3 significant digits is left: 1+3+3, 3+3 and 2+3 groups', () => {
    allLeft('N1', [j('1_', '000_', '000'), j('3_', '600_', '000'), j('300_', '000'), j('120_', '000'), j('86_', '400')])
  })

  test('N2 a decimal of at most 3 significant digits is left: an epsilon and a grouped whole part with a 3-digit fraction', () => {
    allLeft('N2', [j('0.', '000001'), j('0.', '00025'), j('1_', '500.', '000'), j('12.', '5000')])
  })

  test('N3 a product of two runs of at most 2 significant digits each is left', () => {
    allLeft('N3', [j('60', '*', '1000'), j('24', '*', '3600'), j('1000', '*', '60'), j('3600', '*', '24')])
  })

  test('G1 a bar of one glyph, or of two glyphs with one change, is left', () => {
    allLeft('G1', [run(FULL, 16), j(run(FULL, 8), run(LIGHT, 8)), j(run(FULL, 40), run(LIGHT, 24)), run(DARK, 64)])
  })

  test('G2 the ascending eighth-block ramp repeated 1 to 4 times is left', () => {
    allLeft('G2', [RAMP, run(RAMP, 2), run(RAMP, 3), run(RAMP, 4)])
  })

  test('digit-only 8 to 12 digits in groups of three stays hidden', () => {
    const digits = j('482193', '765012')
    allHidden('grouped', [8, 9, 10, 11, 12].map(n => grouped(digits.slice(0, n))))
  })

  test('a grouped integer with 4 or more significant digits stays hidden', () => {
    allHidden('sig', [j('4_', '821_', '000'), j('48_', '219'), j('4_', '821_', '937'), j('482_', '193')])
  })

  test('a round grouped integer over 9 characters stays hidden', () => {
    allHidden('round', [j('10_', '000_', '000'), j('1_', '000_', '000_', '000')])
  })

  test('a one-dot value with 4 or more significant digits, or over 9 characters, stays hidden', () => {
    allHidden('dot', [j('4821.', '937650'), j('48219376.', '50'), j('4.', '821937'), j('1_', '234.', '567'), j('4.', '82100'), j('500.', '000000')])
  })

  test('an operand chain of 3 or more stays hidden', () => {
    allHidden('chain', [j('7*', '24*', '3600'), j('2*', '3*', '4*', '5*', '6')])
  })

  test('an operand with 3 or more significant digits stays hidden', () => {
    allHidden('operand', [j('125', '*', '60'), j('48', '*', '2193'), j('4821', '*', '9376')])
  })

  test('a join by / or % stays hidden', () => {
    allHidden('join', [j('60', '/', '1000'), j('24', '/', '3600'), j('60', '%', '1000'), j('24', '%', '3600')])
  })

  test('braille of 16, 64 and 256 glyphs stays hidden, also as a bar of one or two glyphs', () => {
    allHidden('braille', [braille(16), braille(64), braille(256), run('\u28ff', 16), j(run('\u28ff', 8), run('\u2840', 8))])
  })

  test('two block glyphs with 2 or more changes stay hidden', () => {
    allHidden('changes', [run(j(FULL, LIGHT), 8), run(j(FULL, LIGHT), 32), j(run(FULL, 6), run(LIGHT, 6), run(FULL, 4))])
  })

  test('three distinct block glyphs stay hidden', () => {
    allHidden('three', [j(run(FULL, 6), run(DARK, 5), run(LIGHT, 5)), j(run(FULL, 30), run(MEDIUM, 20), run(LIGHT, 14))])
  })

  test('a bar of 65 glyphs stays hidden', () => {
    allHidden('long', [run(FULL, 65), j(run(FULL, 40), run(LIGHT, 25))])
  })

  test('a ramp out of order, descending, or repeated 5 times stays hidden', () => {
    const swapped = j('\u2581\u2582\u2584\u2583', '\u2585\u2586\u2587\u2588')
    const descending = j('\u2588\u2587\u2586\u2585', '\u2584\u2583\u2582\u2581')
    const replaced = j('\u2581\u2582\u2583\u2580', '\u2585\u2586\u2587\u2588')
    allHidden('ramp', [run(swapped, 2), run(descending, 2), run(replaced, 2), run(RAMP, 5)])
  })

  test('the exempt shapes stay hidden when quoted or in JSON', () => {
    allHidden('quoted', [j('1_', '000_', '000'), j('0.', '000001'), j('60', '*', '1000'), run(FULL, 16), j(run(FULL, 8), run(LIGHT, 8)), run(RAMP, 2)], quoted)
  })

  test('a strong name still needs a key-shaped value', () => {
    const name = j('STORAGE', '_KEY')
    check('round', left(j(name, '=', '1_', '000_', '000')))
    check('wide', left(j(name, '=', '4_', '821_', '937')))
    const key = j('Ab3dEf7hJk9mNp2q', 'Rs4tUv6wXy8zCd5e', 'Gh1jKm3nPq7r')
    check('key', hidden(j(name, '=', key), key))
  })

  test('a numeric rest next to a marker is judged like the bare rest', () => {
    const marker = j('[JANITOR', '-REDACTED:', 'github-token]')
    const round = j('1_', '000_', '000')
    const wide = j('4_', '821_', '937')
    check('round rest left', left(j(ENV, '=', marker, round)))
    check('wide rest hidden', hidden(j(ENV, '=', marker, wide), wide))
  })

  test('KNOWN MISS short-unquoted-braille: unquoted braille of 1 to 15 glyphs under a secret name is left visible, braille of 16 glyphs and quoted braille of 4 are hidden', () => {
    for (const n of [1, 4, 8, 15]) check(j('short ', String(n)), left(j(ENV, '=', braille(n))))
    check('16', hidden(j(ENV, '=', braille(16)), braille(16)))
    check('quoted 4', hidden(j(ENV, '="', braille(4), '"'), braille(4)))
  })

  test('KNOWN MISS bare-digits-under-secret-name: a bare value of 1 to 7 digits under a secret name is left in every form, quoted and JSON included, 8 digits are hidden', () => {
    for (const value of [j('48', '21'), j('482', '193'), j('482', '1937')]) {
      for (const [where, text] of [...unquoted(value), ...quoted(value)]) check(j(String(value.length), ' ', where), left(text))
    }
    const eight = j('4821', '9376')
    check('eight', hidden(j(ENV, '=', eight), eight))
  })

  test('KNOWN MISS unquoted-value-under-6-characters: an unquoted value under 6 characters under a secret name is left, the same value quoted is hidden', () => {
    for (const value of [j('4_', '821'), j('Ab3', 'd9')]) {
      check(j('unquoted ', value.length.toString()), left(j(ENV, '=', value)))
      check(j('quoted ', value.length.toString()), hidden(j(ENV, '="', value, '"'), value))
    }
  })
})
