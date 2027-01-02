import { describe, expect, test } from '../../test-support/testing.ts'

import { countOf, redact, redactDeep } from '../patterns'
import { minMs } from './load/timing'

// Fake tokens are assembled at run time from a short repeated piece.
const piece = 'a1b2c3d4e5f6'
const token = (length: number): string => piece.repeat(Math.ceil(length / piece.length)).slice(0, length)

describe('a token in the user part of a URL, with no password, is hidden (secrets-shield-core#8)', () => {
  test('a 40-character hex token and a 32-character mixed token are hidden as a url-password hit', () => {
    for (const user of [token(40), token(32), `Ab9${token(29)}`, `${token(20)}_${token(20)}-x`]) {
      for (const frame of [`https://${user}@host.example/path`, `git clone http://${user}@host.example/o/r.git`, `url = "https://${user}@host.example"`, `git+https://${user}@host.example/x`]) {
        const done = redact(frame)
        expect(done.text.includes(user)).toBe(false)
        expect(done.hits).toEqual({ 'url-password': 1 })
        expect(redact(done.text).text).toBe(done.text)
      }
    }
  })
  test('the token is hidden elsewhere in the same text too, and through redactDeep', () => {
    const user = token(40)
    const done = redact(`clone https://${user}@host.example/o/r then export TOKEN_COPY=${user}`)
    expect(done.text.includes(user)).toBe(false)
    const deep = redactDeep({ a: `https://${user}@host.example/x`, b: `again ${user} here` })
    expect(JSON.stringify(deep.value).includes(user)).toBe(false)
    expect(deep.hits['url-password']).toBeGreaterThanOrEqual(1)
  })
  test('a short, word-like, slug, name or email user part is left alone', () => {
    const users = [token(31), 'git', 'user.name', 'first.last', `${'abcdefgh'.repeat(5)}`, `${'my-app-db-credentials-for-the-team'}`, `${token(20)}.${token(20)}`, 'x'.repeat(40), '1'.repeat(40), `${'12345678'.repeat(5)}`]
    for (const user of users) {
      const frame = `https://${user}@host.example/path`
      const done = redact(frame)
      expect({ user, text: done.text }).toEqual({ user, text: frame })
      expect(countOf(done.hits)).toBe(0)
    }
  })
  test('a user:password URL and a token hidden first by its own rule are counted once', () => {
    const password = token(12)
    expect(redact(`https://bob:${password}@host.example`).hits).toEqual({ 'url-password': 1 })
    const ghp = ['ghp', '_', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'].join('')
    expect(redact(`https://${ghp}@github.com/o/r.git`).hits).toEqual({ 'github-token': 1 })
  })
  // WHY timeoutMs 180000: the whole file needs 1.2 s of CPU, and on 2026-12-23 this test took 65 s of wall time in a full run at a load of 160 on 14 cores. The bound of 2000 ms below stays.
  test('a long run with no @ after it is read in linear time', { timeoutMs: 180000 }, () => {
    const text = `https://${token(2_000_000)} and more`
    expect(redact(text).hits).toEqual({})
    // CPU time, so a loaded machine does not decide it (tests/load/timing.ts).
    expect(minMs(() => redact(text).text.length, 1).ms).toBeLessThan(2000)
  })
})

// WHY this pin is here and not in known-misses.test.ts: when it was written, any edit of that file failed the commit-time scan of a consumer, which cannot baseline a finding that has no line number (an issue of that consumer). The title follows that file's convention (KNOWN MISS <slug>) and KNOWN-MISSES.md names it.
const wordLike = 'fake-token-for-tests'
describe('known misses: tokens in the user part of a URL', () => {
  test('KNOWN MISS url-user-token-not-key-shaped: a short or word-like token in the user part of a URL is not hidden, a 40-character one is', () => {
    const short = token(31)
    const long = token(40)
    expect(short.length).toBe(31)
    expect(long.length).toBe(40)
    expect(redact(`https://${wordLike}@host.example/path`).text.includes(wordLike)).toBe(true)
    expect(redact(`https://${short}@host.example/path`).text.includes(short)).toBe(true)
    expect(redact(`https://${long}@host.example/path`).text.includes(long)).toBe(false)
  })
})
