// secrets-shield-core#36: redactDeep judges the value of a member with the name of the member, as redactJsonLine does in the serialized object.
import { describe, expect, test } from '../../test-support/testing.ts'

import { mapStrings, mark, redactDeep, redactJsonLine } from '../patterns'

const plain = ['Zq7k', 'P2mX9', 'vLt4'].join('')
const hex = ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join('')
const basic = ['Basic ', 'dXNlcj', 'pacXdlcnR5', 'MTIz'].join('')
const NAMES = ['password', 'passwd', 'pwd', 'pass', 'passphrase', 'token', 'api_key', 'apiKey', 'x-api-key', 'X-Auth-Token', 'secret', 'clientSecret', 'credentials', '_authToken', 'privateKey', 'access_key', 'DB_PASSWORD', 'PGPASSWORD', 'SSHPASS', 'REDISCLI_AUTH', 'session_secret', '_gitlab_session', 'Authorization', 'Proxy-Authorization', 'redis.cookie', 'password=', 'user', 'content', 'token_type', 'next_page_token']

describe('redactDeep judges a member value by its name', () => {
  test('a password without a form of its own is hidden, and its copies too', () => {
    expect(redactDeep({ user: 'ann', password: plain, port: 5432 })).toEqual({ value: { user: 'ann', password: mark('assignment'), port: 5432 }, hits: { assignment: 1 } })
    expect(redactDeep({ log: [`login ${plain}`], db: { password: plain } }).value).toEqual({ log: [`login ${mark('assignment')}`], db: { password: mark('assignment') } })
  })

  // The guard of the prefilter by name: a name that redactJsonLine judges must be in its net.
  test('it hides under a name what redactJsonLine hides in the serialized object', () => {
    let hidden = 0
    for (const name of NAMES) for (const value of [plain, hex, basic, `session=${hex}; a=1`, JSON.stringify({ a: plain }), `${plain}"`, 'word', '9.9.9']) {
      const doc = { [name]: value }
      const deep = redactDeep(doc).value as Record<string, string>
      const line = JSON.parse(redactJsonLine(JSON.stringify(doc)).text) as Record<string, string>
      for (const secret of [plain, hex, basic.slice(6)]) {
        if (!value.includes(secret) || Object.values(line)[0]!.includes(secret)) continue
        hidden++
        expect([name, value.length, Object.values(deep)[0]!.includes(secret)]).toEqual([name, value.length, false])
      }
    }
    expect(hidden).toBeGreaterThan(90)
  })

  test('a word, a name about a secret and the items of an array stay, and the value itself comes back', () => {
    for (const value of [{ password: 'string' }, { token_type: plain }, { password: '' }, { password: 42 }, { passwords: [plain] }, { list: [{ name: plain }] }]) expect(redactDeep(value).value).toBe(value)
  })

  test('a second run changes nothing', () => {
    for (const value of [plain, `${plain}"`, `a "${plain}`, JSON.stringify({ a: plain })]) {
      const once = redactDeep({ password: value }).value
      expect(redactDeep(once)).toEqual({ value: once, hits: {} })
    }
  })

  // The member step runs last, so what the other walks find is hidden as before. In the first form of this change the member was hidden whole before them, and each of these copies showed.
  test('a secret inside a judged member is still found, and its copy in another member hidden', () => {
    const [name, tok] = [['pass', 'word'].join(''), ['TOK', 'EN'].join('')]
    const rest = ['k7w2q9', 'Xm3Vd8'].join('')
    const inner = [`{"a":"x\\n${name}=${plain}"}`, `{"a":"${tok}=\\"${plain}\\""}`, `ok\n{"a":"x\\n${name}=${plain}"}`]
    for (const text of inner) for (const key of ['secret', 'credentials', 'SecretString', 'sessionData']) {
      expect([key, JSON.stringify(redactDeep({ [key]: text, log: plain }).value).includes(plain)]).toEqual([key, false])
    }
    expect(JSON.stringify(redactDeep({ data: `{"a":"${tok}=\\"${plain}\\""}`, log: plain, [name]: `${plain}"` }).value).includes(plain)).toBe(false)
    expect(JSON.stringify(redactDeep({ [name]: plain, log: `{"m":"x\\t${tok}=${plain}${rest}"}` }).value).includes(rest)).toBe(false)
  })

  test('a copy of a longer member value is hidden whole when a shorter value stands in it', () => {
    const [name, rest] = [['pass', 'word'].join(''), ['k7w2q9', 'Xm3Vd8'].join('')]
    for (const long of [plain + rest, rest + plain]) {
      const out = redactDeep({ log: `${name}=${plain}`, x: long, list: [`see ${long} end`], [name]: long }).value
      expect(out).toEqual({ log: `${name}=${mark('assignment')}`, x: mark('assignment'), list: [`see ${mark('assignment')} end`], [name]: mark('assignment') })
    }
  })

  test('the rest of a longer member value does not show beside a hidden number, behind a dollar sign, or when another string names the value too', () => {
    const [short, rest] = [['Qz7Lm2', 'KdX4'].join(''), ['k9Zr', 'TbXw'].join('')]
    const PASS = ['pass', 'word'].join('')
    const log = `API_KEY=${short}`
    const objects = [
      { log, x: `["${PASS}=",48213377,"y","${short}${rest}"]`, [PASS]: short + rest },
      { log, x: `use ${short}$${rest}`, [PASS]: `${short}$${rest}` },
      { [PASS]: short + rest, q: log, x: `${short}${rest}\x1b[0m Bearer ${hex}`, log: `${PASS}=${short}${rest}` },
    ]
    for (const [i, each] of objects.entries()) {
      const out = redactDeep(each).value as Record<string, string>
      expect([i, JSON.stringify(out).includes(rest), JSON.stringify(out).includes(short)]).toEqual([i, false, false])
      if (i === 0) expect(() => JSON.parse(out.x!)).not.toThrow()
      expect(redactDeep(out).value).toEqual(out)
    }
  })

  test('a secret in a name is no hit, because names are not rewritten', () => {
    for (const value of [{ [`https://auth:${plain}@h.example/x`]: 'up' }, { [`export TOKEN=${plain} x`]: 'hello' }, { [`mysql --${['pass', 'word'].join('')}=${plain}`]: 'ok' }]) {
      const done = redactDeep(value)
      expect(done.value).toBe(value)
      expect(done.hits).toEqual({})
    }
  })

  test('the state of a source file and a sentence without blanks stay', () => {
    const file = (rest: string): string => ['tok', 'en'].join('') + rest
    for (const value of [{ [file('.ts')]: 'modified' }, { [`a/${file('-key.test.tsx')}`]: 'added12' }, { [`x-${file('-plan.json')}`]: hex }, { [`invalid_${file('_message')}`]: '\u4ee4\u724c\u65e0\u6548\uff0c\u8bf7\u91cd\u65b0\u767b\u5f55' }]) expect(redactDeep(value).value).toBe(value)
    expect(redactDeep({ 'redis.cookie': `session=${plain}`, 'app.token': plain }).value).toEqual({ 'redis.cookie': `session=${mark('assignment')}`, 'app.token': mark('assignment') })
  })

  test('mapStrings tells an item of an array from a member', () => {
    const seen: unknown[] = []
    mapStrings({ a: 'x', b: ['y', { c: 'z' }] }, (text, key, isItem) => {
      seen.push([text, key, isItem])
      return text
    })
    expect(seen).toEqual([['x', 'a', false], ['y', 'b', true], ['z', 'c', false]])
  })
})
