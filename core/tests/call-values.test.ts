// Secret values passed as the second argument of a call whose first argument is a secret name (an issue of a consumer), and the count of what an
// unterminated private key hides (another issue of that consumer). Every fake is built at run time and no call with a literal value stands in this file.
import { describe, expect, test } from '../../test-support/testing.ts'

import { mark, openKeyChars, redact, redactJsonLine } from '../patterns'
import { measureLinear } from './load/timing'

const j = (...parts: string[]) => parts.join('')
const VALUE = j('Jq8Rm3', 'Tz6Wv1Kc9Bn4Hd')
const HIDDEN = mark('assignment')

describe('call form: a secret name, then the value', () => {
  test('the value is hidden in each call form, and the call and the name stay', () => {
    const forms: Array<(v: string) => string> = [
      v => `vi.stubEnv("OPENROUTER_API_KEY", "${v}");`,
      v => `setenv("SERVICE_TOKEN", "${v}", 1);`,
      v => `os.environ.setdefault('CLIENT_SECRET', '${v}')`,
      v => `headers.setdefault("X-Api-Key", "${v}")`,
      v => `monkeypatch.setenv("DB_PASSWORD", "${v}")`,
      v => `os.putenv(b"DB_PASSWORD", b"${v}")`,
      v => `configure("access_token", ${'`'}${v}${'`'})`,
      v => `vi.stubEnv(\n  "OPENROUTER_API_KEY",\n  "${v}",\n)`,
    ]
    for (const form of forms) expect(redact(form(VALUE))).toEqual({ text: form(HIDDEN), hits: { assignment: 1 } })
  })

  test('a name that is not secret, a placeholder, a slot name and a tuple with no callee stay as written', () => {
    const inputs = [
      `vi.stubEnv("APP_MODE", "${VALUE}")`,
      `setenv("TOKEN_URL", "${VALUE}")`,
      `count("max_tokens", "${VALUE}")`,
      'vi.stubEnv("API_KEY", "changeme")',
      'monkeypatch.setenv("API_KEY", "${OTHER_KEY}")',
      'getenv("API_KEY", "")',
      'save("STORAGE_KEY", "todos-vuejs")',
      `pair = ("password", "${VALUE}")`,
      // A space before the parenthesis is a tuple or a list of names, not a call.
      `if name in ("GITHUB_TOKEN", "${VALUE}"):`,
    ]
    for (const input of inputs) expect(redact(input)).toEqual({ text: input, hits: {} })
  })

  // The reports of a consumer and of an earlier report tool quote the rules of this library, 12 such calls on one line.
  test('a beginning that the token rules know, alone or as alternatives, stays; with more behind it the value is hidden', () => {
    const hex = '0a1b2c3d'.repeat(8)
    const mixed = 'aB3dE5fG7hJ9'.repeat(10)
    // The body that makes a whole token of each beginning, so that every one of them is proven to be a rule's own.
    const bodies: Array<[string[], string]> = [
      [['-ant-', '-proj-', '-svcacct-', '-admin-'].map(part => j('sk', part)), mixed],
      [[j('sk', '-'), j('hf', '_'), j('GOC', 'SPX-'), j('ya', '29.'), j('1/', '/0'), j('xo', 'xb-'), j('wh', 'sec_'), j('sk', '_live_'), j('rk', '_test_'), j('pypi', '-AgE')], mixed],
      [['AKIA', 'ASIA'], 'Q7RT9WXY2KLM4NPB'],
      [['AIza'], mixed.slice(0, 35)],
      [['dop_v1_', 'doo_v1_', 'dor_v1_'], hex],
      [['ghp_', 'gho_', 'ghu_', 'ghs_', 'ghr_', 'github_pat_', 'npm_', 'dckr_pat_', 'dckr_oat_'], mixed.slice(0, 36)],
      [['pat', 'oas', 'dt', 'rtr', 'rt', 'cbt', 'ptt', 'ft', 'imt', 'agent', 'wt', 'soat', 'ffct'].map(part => `gl${part}-`), mixed.slice(0, 24)],
      [['GR1348941'], mixed.slice(0, 20)],
      [['SG.'], `${mixed.slice(0, 22)}.${mixed.slice(0, 43)}`],
      [[j('xa', 'pp-')], '1-A0B1C2D3E-1234567890-0a1b2c3d4e5f'],
      [[j('xo', 'xe-')], `1-${'A1B2'.repeat(37)}`],
      [[j('xoxe.', 'xoxb-'), j('xoxe.', 'xoxp-')], `1-${'A1B2'.repeat(41)}`],
      [['eyJ'], `${mixed.slice(0, 20)}.eyJ${mixed.slice(0, 20)}.${mixed.slice(0, 20)}`],
    ]
    const call = (value: string) => `rule('deploy-token', '${value}')`
    for (const [beginnings, body] of bodies)
      for (const beginning of beginnings) {
        expect(redact(call(beginning))).toEqual({ text: call(beginning), hits: {} })
        const whole = redact(`value ${beginning}${body} end`)
        expect({ beginning, hits: whole.hits.assignment ?? 0, isHidden: whole.text !== `value ${beginning}${body} end` }).toEqual({ beginning, hits: 0, isHidden: true })
      }
    for (const several of ['(?:glrtr-|glrt-)', '(AKIA|ASIA)', 'AKIA|ASIA']) expect(redact(call(several))).toEqual({ text: call(several), hits: {} })
    // Anything else in the value, another case, or a short value that is no beginning: a password can have that form.
    for (const other of ['gldt-7', 'xgldt-', 'GLDT-', 'akia', 'AKIA|Tz6Wv1', '(AKIA|ASIA', 'AKIA|', 'glxx-', 'xoxe.xoxa-', 'QX77', 'GR1348942'])
      expect(redact(call(other))).toEqual({ text: call(HIDDEN), hits: { assignment: 1 } })
  })

  test('a short value given to a helper that joins strings is hidden too: the rule cannot tell its first text from a name', () => {
    const joined = (value: string) => `j('secret', '${value}')`
    expect(redact(joined('Tz6'))).toEqual({ text: joined(HIDDEN), hits: { assignment: 1 } })
  })

  test('a provider token keeps its own kind, a second pass finds nothing and a copy is hidden too', () => {
    const token = j('gh', 'p_', 'aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3zA5')
    expect(redact(`vi.stubEnv("GITHUB_TOKEN", "${token}")`).hits).toEqual({ 'github-token': 1 })
    const once = redact(`vi.stubEnv("API_KEY", "${VALUE}")\necho ${VALUE}`)
    expect(once.text).toBe(`vi.stubEnv("API_KEY", "${HIDDEN}")\necho ${HIDDEN}`)
    expect(redact(once.text)).toEqual({ text: once.text, hits: {} })
  })

  test('an escaped quote stays inside the value, a value cut off is hidden, and a JSON line stays JSON', () => {
    const escaped = j(VALUE, '\\', '"', 'tail')
    expect(redact(`setenv("API_KEY", "${escaped}")`).text).toBe(`setenv("API_KEY", "${HIDDEN}")`)
    // Built from pieces: written whole, this cut-off call would read as a secret to the commit scan.
    const cutOff = (v: string) => j('setenv("API_KEY", ', '"', v)
    expect(redact(cutOff(VALUE)).text).toBe(cutOff(HIDDEN))
    // A single-quoted value holding a double quote is not read: on a raw JSON line that quote ends the string.
    const withQuote = j(VALUE, '"', 'tail')
    expect(redact(`setenv('API_KEY', '${withQuote}')`).hits).toEqual({})
    const line = JSON.stringify({ a: "f('token', '", b: `${VALUE}'` })
    expect(() => JSON.parse(redactJsonLine(line).text)).not.toThrow()
    const closing = JSON.stringify([{ k: { a: "f('token'," } }, 'x'])
    expect(redactJsonLine(closing)).toEqual({ text: closing, hits: {} })
    const nested = JSON.stringify({ command: `vi.stubEnv("API_KEY", "${VALUE}")` })
    expect(redactJsonLine(nested).text).toBe(JSON.stringify({ command: `vi.stubEnv("API_KEY", "${HIDDEN}")` }))
  })

  test('many calls whose value stops at the next call: growth is linear', { timeoutMs: 120000 }, () => {
    // Each value holds a space, so none is hidden or skipped and every opening is walked: a walk that ran past its own quote would be quadratic.
    const unit = "f('token', 'ab "
    const t = measureLinear(text => redact(text).text.length, repeats => unit.repeat(repeats), 1000, 8000)
    expect(t.verdict, `call form growth: ratio ${t.ratio.toFixed(2)}, sizes ${t.smallSize}-${t.bigSize}, ${t.rounds} rounds`).toBe('linear')
  })
})

describe('private key with no END line: the count of what is hidden', () => {
  const begin = j('-----BEGIN ', 'RSA PRIVATE KEY-----')
  const end = j('-----END ', 'RSA PRIVATE KEY-----')

  test('counts from the BEGIN line to the end of each string, and nothing for a closed block', () => {
    const open = `${begin}\nbody\nlater command output`
    expect(openKeyChars(`before\n${open}`)).toBe(open.length)
    expect(openKeyChars({ stdout: open, stderr: open, n: 1 })).toBe(2 * open.length)
    expect(openKeyChars(`${begin}\nbody\n${end}\nafter`)).toBe(0)
    expect(openKeyChars('nothing here')).toBe(0)
  })
})
