// secrets-shield-core#36: redactDeep judges the value of a member with the name of the member, as redactJsonLine does in the serialized object.
import { describe, expect, test } from 'claude-code/testing'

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

  test('mapStrings tells an item of an array from a member', () => {
    const seen: unknown[] = []
    mapStrings({ a: 'x', b: ['y', { c: 'z' }] }, (text, key, isItem) => {
      seen.push([text, key, isItem])
      return text
    })
    expect(seen).toEqual([['x', 'a', false], ['y', 'b', true], ['z', 'c', false]])
  })
})
