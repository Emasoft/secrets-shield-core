import { describe, expect, test } from 'claude-code/testing'

import { redactAnsi } from '../ansi'
import { countOf, mark, redact, redactDeep, redactJsonLine } from '../patterns'
import { minMs } from './load/timing'

// WHY this file exists: a cookie value with a secret-looking name is hidden in a cookie context (a Cookie or Set-Cookie header, the -b / --cookie argument of curl, a "Cookie" key).
// Every secret is assembled at run time, so no line of this file reads as a secret.
const j = (...parts: string[]) => parts.join('')
const hex = j('7c1e9a4f2b8d6035', 'ae17c94b2f60d8a3')
const other = j('Qm4Xv9', 'Tz2Lp7Rc')
const letters = j('QwErTy', 'UiOpAsDf')
const M = mark('assignment')
const ESC = String.fromCharCode(27)
const sgr = (codes: string) => j(ESC, '[', codes, 'm')

/** `build(secret)` comes back as `build` of the marker, with one hit, and a second pass changes nothing. */
const hides = (build: (secret: string) => string, secret = hex) => {
  const done = redact(build(secret))
  expect(done).toEqual({ text: build(M), hits: { assignment: 1 } })
  expect(redact(done.text)).toEqual({ text: done.text, hits: {} })
}
const stays = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })

describe('a secret cookie value is hidden in a cookie context', () => {
  test('a Cookie header, the other pairs stay', () => {
    hides(v => `Cookie: theme=dark; session=${v}; lang=en`)
  })

  test('a Set-Cookie header, the attributes stay', () => {
    hides(v => `Set-Cookie: session=${v}; Path=/app; Domain=example.test; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Max-Age=3600; SameSite=Lax`)
  })

  test('a lowercase header, and a value that holds what ends a mid-line value', () => {
    hides(v => `cookie: auth_token=${v}`, j(hex, '&', other, ',', other, '#x'))
  })

  test('a header inside the quotes of a curl command', () => {
    hides(v => `curl -H 'Cookie: session=${v}' https://example.test/a`)
    hides(v => `curl -H "Set-Cookie: session=${v}; Path=/" https://example.test/a`)
  })

  test('curl -b and --cookie, attached, after other short flags and in a path to curl', () => {
    hides(v => `curl -b 'sessionid=${v}; theme=dark' https://example.test/`)
    hides(v => `curl -b session=${v} https://example.test/`)
    hides(v => `curl -bsession=${v} https://example.test/`)
    hides(v => `curl -sSb "theme=dark; session=${v}" https://example.test/`)
    hides(v => `curl --cookie "session=${v}" https://example.test/`)
    hides(v => `/usr/bin/curl --cookie="session=${v}" https://example.test/`)
    hides(v => `curl "https://example.test/?a=1&c=2" --cookie 'session=${v}'`)
    hides(v => `curl -s https://example.test 2>&1 -b session=${v}`)
    hides(v => `sh -c "curl -b 'session=${v}' https://example.test"`)
  })

  test('curl split with trailing backslashes, the flag on a later line', () => {
    hides(v => `curl -s https://example.test \\\n  -H 'Accept: */*' \\\n  -b 'session=${v}'`)
    hides(v => `curl https://example.test \\\r\n  --cookie session=${v}`)
    hides(v => `curl https://example.test -d '{\n  "a": 1\n}' \\\n  -b session=${v}`)
    hides(v => `curl https://example.test --cookie \\\n  "session=${v}"`)
  })

  test('a quote that never closes, in prose, does not hide a later curl command from the pass', () => {
    hides(v => `ask the curl 'guide\ncurl -b session=${v} https://example.test/`)
    hides(v => `curl 'one\ncurl 'two\ncurl --cookie session=${v}`)
    hides(v => `curl 'cut\ncurl -b session=${v} u\nit's ok`)
    hides(v => `$ curl "cut\n$ curl -b session=${v} u\nsay "ok`)
  })

  test('an unmatched quote in earlier prose does not stop a later command from reading data over several lines', () => {
    hides(v => `the curl 'guide\ncurl -d '{\n"a":1\n}' \\\n -b session=${v} https://example.test/`)
    hides(v => `the curl 'guide\n$ curl -s u\ncurl -d '{\n"a":1\n}' \\\n -b session=${v}`)
    hides(v => `the curl "guide\ncurl -d "{\n}" \\\n -b session=${v}`)
  })

  test('a closed quoted argument with a line that starts with curl does not hide the flags after it', () => {
    hides(v => `curl -d 'note:\ncurl x\n' -b session=${v} u`)
    hides(v => `curl -d "run:\n$ curl x" \\\n --cookie session=${v} u`)
  })

  test('the session names, and a next-auth session token', () => {
    for (const name of ['session', 'sessionid', 'sessionId', 'sessid', 'PHPSESSID', 'JSESSIONID', 'next-auth.session-token']) {
      hides(v => `Cookie: ${name}=${v}`)
    }
  })

  test('one surrounding quote pair is syntax, also an escaped one, and a quoted value with a space does not end the pairs', () => {
    hides(v => `Cookie: session="${v}"`)
    hides(v => `Cookie: session='${v}'; a=1`)
    hides(v => `curl -H "Cookie: session=\\"${v}\\"" https://example.test/`)
    hides(v => `Cookie: theme="dark mode"; session=${v}`)
    hides(v => `Cookie: session=""; token=${v}`)
  })

  test('two headers on one line are both read', () => {
    expect(redact(`sent Cookie: a=1 got Set-Cookie: session=${hex}`)).toEqual({ text: `sent Cookie: a=1 got Set-Cookie: session=${M}`, hits: { assignment: 1 } })
  })

  test('a "Cookie" or "set-cookie" key through redactJsonLine, once', () => {
    for (const build of [
      (v: string) => `{"Cookie":"session=${v}; theme=dark","n":1}`,
      (v: string) => `{"headers": {"set-cookie": "session=${v}; Path=/"}}`,
      (v: string) => `{"set-cookie":["theme=dark","session=${v}; HttpOnly"],"a":["session=x1y2z3"]}`,
      (v: string) => `{"cookie":"session=\\"${v}\\""}`,
    ]) {
      expect(redactJsonLine(build(hex))).toEqual({ text: build(M), hits: { assignment: 1 } })
      expect(redactJsonLine(build(M))).toEqual({ text: build(M), hits: {} })
    }
  })

  test('an object with a "Cookie" property through redactDeep', () => {
    const build = (v: string) => ({ url: 'https://example.test', headers: { Cookie: `session=${v}; theme=dark` }, note: 'session=abc123' })
    const done = redactDeep(build(hex))
    expect(done).toEqual({ value: build(M), hits: { assignment: 1 } })
    expect(redactDeep(done.value)).toEqual({ value: done.value, hits: {} })
    const list = (v: string) => ({ 'set-cookie': ['theme=dark; Path=/', `PHPSESSID=${v}; HttpOnly`] })
    expect(redactDeep(list(hex))).toEqual({ value: list(M), hits: { assignment: 1 } })
  })

  test('redactAnsi with colour codes inside the value', () => {
    const build = (v: string) => j('Cookie: session=', v.slice(0, 5), sgr('31'), v.slice(5), sgr('0'), ' ok')
    expect(redactAnsi(build(hex))).toEqual({ text: build('*'.repeat(hex.length)), hits: { assignment: 1 } })
  })
})

describe('what stays visible', () => {
  test('a name that is not secret, and pagination names', () => {
    stays(`Cookie: theme=${letters}; lang=en-GB`)
    for (const name of ['page_token', 'next_token', 'nextPageToken', 'cursor', 'continuation_token']) stays(`Cookie: ${name}=${letters}`)
  })

  test('Set-Cookie attributes', () => {
    stays('Set-Cookie: theme=dark; Path=/account/settings; Domain=example.test; Max-Age=3600; SameSite=Strict; Secure')
  })

  test('outside a cookie context a short session value stays', () => {
    stays(j('session', '=', hex))
    stays(`curl https://example.test/ ; tool -b session=${hex}`)
  })

  test('-b of a program that is not curl, also after a curl command', () => {
    stays(`tar -b session=${hex}`)
    stays(`curl https://example.test/ | tar -b session=${hex}`)
    stays(`curl https://example.test/ && grep -b session=${hex} log`)
    stays(`curl https://example.test/\ngrep -b session=${hex} log`)
    stays(`curl --cookie-jar session=${hex} https://example.test/`)
    stays(`curl -b cookies.txt https://example.test/`)
  })

  test('short values, placeholders and markers', () => {
    stays('Cookie: session=ab')
    stays('Cookie: session=<your-session>; token=$TOKEN; sessid=${SESSID}')
    stays(`Cookie: session=${M}; token=[REDACTED-BY-SECRET-SHIELD. Type: assignment. ID: 00000000-0000-4000-8000-000000000000]`)
  })
})

describe('known over-hide', () => {
  test('an older rule hides a pagination cookie value that has a digit', () => {
    for (const name of ['page_token', 'next_token', 'prev_token', 'nextPageToken', 'continuation_token']) {
      expect(redact(`Cookie: ${name}=${other}`).text.includes(other)).toBe(false)
    }
  })
})

describe('a cookie value stays inside its JSON string', () => {
  test('an empty value at the end of a list item takes no bracket with it', () => {
    for (const item of ['Cookie: password=', 'Cookie: session=', `Cookie: a=${hex}; password=`, "curl -b '", 'curl --cookie session=']) for (const doc of [[item, 7], { l: [item, 7, null], t: `password=${hex}` }, { d: JSON.stringify([item, 7]) }]) for (const layout of [0, 2]) {
      const text = JSON.stringify(doc, null, layout)
      for (const out of [redact(text).text, redactJsonLine(text).text]) expect(() => JSON.parse(out)).not.toThrow()
    }
    // With other text on the line the value runs on as before: what stands behind the JSON can be a secret.
    expect(redact(`x ["Cookie: session=",1]token=token=${hex}`).text).not.toContain(hex)
  })
  test('a number behind such a name stays hidden, and the document stays whole', () => {
    const number = ['8261', '9374', '052'].join('')
    const [session, password] = ['session=', 'password='].map(name => ['Coo', 'kie: ', name].join(''))
    for (const doc of [`{"${session}":${number},"x":1}`, `["${password}",${number},"x"]`, `["${password}",${number},${number}]`, JSON.stringify({ d: `{"${session}":${number},"x":1}` })]) {
      for (const out of [redact(doc).text, redactJsonLine(doc).text]) {
        expect(out).not.toContain(number)
        expect(() => JSON.parse(out)).not.toThrow()
      }
    }
    expect(JSON.parse(redact(`{"${session}":${number},"x":1}`).text)).toEqual({ [session!]: mark('assignment'), x: 1 })
  })
})

describe('the cookie passes are linear', () => {
  // 256 KB on one line; the hit count shows every repeat was read.
  const size = 256 * 1024
  const timed = (piece: string, hits: number) => {
    const times = Math.ceil(size / piece.length)
    const text = piece.repeat(times)
    const done = redact(text)
    // CPU time, so a loaded machine does not decide it (tests/load/timing.ts).
    expect(minMs(() => redact(text).text.length, 1).ms).toBeLessThan(1000)
    expect(countOf(done.hits)).toBe(hits * times)
  }

  test('repeated headers', { timeoutMs: 30000 }, () => {
    timed(`Cookie: session=${hex}; `, 1)
    timed('Cookie: a=1 ', 0)
  })

  test('repeated curl commands and words', { timeoutMs: 120000 }, () => {
    timed(`curl -b session=${hex}; `, 1)
    timed('curl ', 0)
    timed('curl "x ', 0)
  })
})

// A code span ends at its own backtick, so what follows it is no argument of the command in it.
test('a curl command in backticks ends at the closing backtick', () => {
  const text = 'see `curl http://h.example` -b session=' + ['Qz7L', 'm2Kd'].join('')
  expect(redact(text).text).toBe(text)
})
