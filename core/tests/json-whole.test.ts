// TRDD-4W9L14BF, item 17: a JSON document that a pass over its raw text broke is written as a document again, and nothing of a secret shows for it.
import { describe, expect, test } from '../../test-support/testing.ts'

import { redactAnsi } from '../ansi'
import { mark, redact, redactBlocks, redactDeep, redactJsonLine, redactText } from '../patterns'
import { redactAll } from '../pipeline'

const value = ['Qz7Lm2Kd', 'Xc9Rt4Wb'].join('')
const other = ['Hq2Lw7Ec', '4Ju9Fx3P'].join('')
const number = ['8261', '9374', '0526'].join('')
const card = ['4111', '1111', '1111', '1111'].join('')
const PASS = ['pass', 'word'].join('')
const M = mark('assignment')
const lines = (value: unknown): string => JSON.stringify(value, null, 2)
const texts: Array<[string, (text: string) => string]> = [['redact', text => redact(text).text], ['redactText', text => redactText(text).text], ['redactAll', text => redactAll(text, []).text]]

describe('a document of JSON stays one', () => {
  test('printed over several lines, a string keeps the quote behind its hidden value', () => {
    for (const [name, run] of texts) {
      expect([name, run(lines([`API_KEY=${value}`, 'x']))]).toEqual([name, lines([`API_KEY=${M}`, 'x'])])
      expect([name, run(lines({ cmd: [`${PASS}: ${value}`], n: 1 }))]).toEqual([name, lines({ cmd: [`${PASS}: ${M}`], n: 1 })])
    }
  })

  test('the same document between other lines, with a comma behind it, and a line of its own', () => {
    for (const [name, run] of texts) {
      const text = `$ cat a.json\n${lines([`API_KEY=${value}`, 'x'])},\n  ${lines({ env: [`API_KEY=${other}`] }).replaceAll('\n', '\n  ')}\nend`
      const out = run(text)
      expect([name, out]).toEqual([name, text.replace(value, M).replace(other, M)])
      const row = `${JSON.stringify([`Cookie: session=${value}; b=`, 'x', 12])},`
      expect(() => JSON.parse(run(row).slice(0, -1))).not.toThrow()
    }
  })

  test('a hidden number is a mark in quotes, also beside a string that lost its quote', () => {
    const doc = `[\n  "API_KEY=${value}",\n  ["${PASS}=",${number},"y"]\n]`
    for (const [name, run] of texts) expect([name, run(doc)]).toEqual([name, doc.replace(value, M).replace(number, `"${M}"`)])
    // A reading without the terminal codes tore the quotes from the mark, and a digit showed.
    const token = ['gh', 'p_', value, other, 'Ab3d'].join('')
    const line = `["${PASS}=",${number},"curl -u me:${token.slice(0, 18)}\\u001b[0m${token.slice(18)}"]`
    for (const [name, run] of texts) {
      const read = JSON.parse(run(line)) as string[]
      expect([name, read.length, read[1]]).toEqual([name, 3, M])
    }
    expect(redactAll(`{"a":${card}}`, []).text).toBe(`{"a":"${mark('payment-card')}"}`)
  })

  test('a document inside a string stays one', () => {
    const inner = lines([`API_KEY=${value}`, 'x'])
    for (const doc of [JSON.stringify([inner, 'y']), JSON.stringify({ a: JSON.stringify([inner]) })]) {
      for (const run of [...texts.map(([, each]) => each), (text: string) => redactJsonLine(text).text]) {
        const out = run(doc)
        expect(out.includes(value)).toBe(false)
        let read = (Object.values(JSON.parse(out) as object) as string[])[0]!
        if (doc.startsWith('{')) read = (JSON.parse(read) as string[])[0]!
        expect(JSON.parse(read)).toEqual([`API_KEY=${M}`, 'x'])
      }
    }
    // The empty cookie value takes the quote, the comma and the number behind it; up to 0.5.0 it took the bracket of the inner document too.
    for (const start of ['Cookie: session=', 'curl -b session=']) {
      const cookie = `["${start}",${number}]`
      for (const [depth, doc] of [[1, JSON.stringify([cookie, 'y'])], [2, JSON.stringify([JSON.stringify([cookie])])]] as const) {
        for (const run of [...texts.map(([, each]) => each), (text: string) => redactJsonLine(text).text]) {
          let read = JSON.parse(run(doc)) as string[]
          for (let i = 0; i < depth; i++) read = JSON.parse(read[0]!) as string[]
          expect([start, depth, read.length]).toEqual([start, depth, 2])
          // redact reads no decoded strings, so it finds only the curl command, and only in the outer document. The two other functions decode them.
          const isDecoded = run !== texts[0]![1] && run !== texts[2]![1]
          if (isDecoded || (depth === 1 && start !== 'Cookie: session=')) expect([start, depth, read[1]]).toEqual([start, depth, M])
        }
      }
    }
  })

  test('redactJsonLine gives back a line that it refused before', () => {
    expect(JSON.parse(redactJsonLine(`["Cookie: session=",${number}]`).text)).toEqual(['Cookie: session=', M])
    const out = redactJsonLine(`[["curl -b session=${value}"],["Cookie: session=",${number},"${PASS}=${other}"]]`).text
    expect(() => JSON.parse(out)).not.toThrow()
    expect([out.includes(value), out.includes(other), out.includes(number)]).toEqual([false, false, false])
  })

  test('redactDeep and redactBlocks repair the text of a string', () => {
    const text = lines([`API_KEY=${value}`, `see ${value}`])
    const hidden = text.replaceAll(value, M)
    expect(redactDeep({ out: text }).value).toEqual({ out: hidden })
    expect(redactBlocks([{ type: 'text', text }, { type: 'tool_result', content: text }]).content).toEqual([{ type: 'text', text: hidden }, { type: 'tool_result', content: hidden }])
  })

  test('redactAnsi still finds the places', () => {
    const doc = `[\n  "API_KEY=${value}",\n  ["${PASS}=",${number},"y"]\n]`
    const out = redactAnsi(doc)
    expect('ansi-unlocated' in out.hits).toBe(false)
    expect(out.text.includes(value) || out.text.includes(number)).toBe(false)
    expect(out.text.startsWith('[\n  "API_KEY=')).toBe(true)
  })
})

describe('what the repair must not do', () => {
  test('a text without a secret comes back as it is, with no hits', () => {
    for (const doc of [lines(['Cookie: a=1; b=', 'x']), lines(['curl -b ', 'x']), lines([`${PASS}=`, 12, 'x']), lines({ a: [true, null, ''] })]) {
      expect(redact(doc)).toEqual({ text: doc, hits: {} })
      expect(redactDeep(doc)).toEqual({ value: doc, hits: {} })
    }
  })

  // The file scanner reads a file again until no hit is left, and with a hit in such a line it never ended.
  test('a document inside a string of which only signs were hidden is no hit, and nothing of it is hunted for', () => {
    const inner = JSON.stringify(['Cookie: session=', true])
    for (const doc of [[inner], [JSON.stringify([inner])], { a: inner, b: inner }]) {
      const line = JSON.stringify(doc)
      expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
    }
    const mixed = JSON.stringify([inner, `API_KEY=${value}`])
    expect(redactJsonLine(mixed)).toEqual({ text: JSON.stringify([inner, `API_KEY=${M}`]), hits: { assignment: 1 } })
  })

  test('a key that runs over the lines of a document stays hidden, and the lines around it are repaired', () => {
    const [begin, end] = [['-----BEGIN RSA PRIV', 'ATE KEY-----'].join(''), ['-----END RSA PRIV', 'ATE KEY-----'].join('')]
    const text = `${lines([`API_KEY=${value}`, 'x'])}\n${begin}\n${value}${other}\n${end}\n${lines([`API_KEY=${other}`, 'y'])}`
    const out = redact(text).text
    expect([out.includes(value), out.includes(other)]).toEqual([false, false])
    expect(out.startsWith(lines([`API_KEY=${M}`, 'x']))).toBe(true)
    expect(out.endsWith(lines([`API_KEY=${M}`, 'y']))).toBe(true)
  })

  test('a stretch that has no mark of its own stays hidden beside a mark that stood for signs only', () => {
    // The codes cut the token, so its later parts are hidden without a mark.
    const token = ['gh', 'p_', value, other, 'Ab3d'].join('')
    const cut = [token.slice(0, 9), token.slice(9, 22), token.slice(22)].join('\\u001b[0m')
    for (const doc of [`[\n  "Cookie: a=1; b=",\n  "x ${cut} API_KEY=${value}"\n]`, `["Cookie: a=1; b=","${cut}",${number}]`]) {
      for (const run of [...texts.map(([, each]) => each), (text: string) => redactJsonLine(text).text]) {
        const out = run(doc)
        expect(() => JSON.parse(out)).not.toThrow()
        for (const part of [token.slice(2, 9), token.slice(9, 22), token.slice(22), value]) expect([doc.length, out.includes(part)]).toEqual([doc.length, false])
      }
    }
  })

  // The findings of the independent read of this repair (d997684b).
  test('a block behind another document or a log line with fewer blanks is repaired too', () => {
    const block = `  ${lines([`API_KEY=${value}`, 'x']).replaceAll('\n', '\n  ')}`
    for (const before of ['{"ok":1}', '[INFO] start', '[\n {', 'ok']) for (const [name, run] of texts) expect([name, before, run(`${before}\n${block}\nend`)]).toEqual([name, before, `${before}\n${block.replace(value, M)}\nend`])
  })

  test('hidden names that would become one leave the document as the pass left it', () => {
    const begin = ['-----BEGIN RSA PRIV', 'ATE KEY-----'].join('')
    const out = redact(`{"k":"${begin}","b":1,"d":2}`).text
    expect(() => JSON.parse(out)).toThrow()
    expect(JSON.parse(redactJsonLine(`{"k":"${begin}","b":1,"d":2}`).text)).toEqual({ k: mark('private-key'), b: 1, d: 2 })
  })

  test('a value that is a document and hidden whole stays one mark', () => {
    for (const inner of ['["x","y"]', '{"a":true,"b":null}', '[123456789]', '{"a":"b"}']) {
      const line = JSON.stringify({ [PASS]: inner })
      for (const run of [...texts.map(([, each]) => each), (text: string) => redactJsonLine(text).text]) expect([inner, JSON.parse(run(line))]).toEqual([inner, { [PASS]: M }])
    }
  })

  test('a run of blanks and a block of very many lines', { timeoutMs: 120000 }, () => {
    const cpu = (text: string): number => {
      const from = process.cpuUsage()
      expect(redact(text).text.includes(value)).toBe(false)
      const { user, system } = process.cpuUsage(from)
      return (user + system) / 1000
    }
    // 14.7 s in the first form of the repair.
    expect(cpu(`x\n{"a":"API_KEY=${value}",${' '.repeat(80000)}"b":1}\ny`)).toBeLessThan(2000)
    // One argument for each line made it throw.
    expect(cpu(`x\n[\n"API_KEY=${value}",\n${'1,\n'.repeat(700000)}1\n]`)).toBeGreaterThan(0)
  })

  test('marks and escapes in the document stay whole, and a second run changes nothing', () => {
    for (const doc of [lines([`API_KEY=${value}`, `API_KEY=${M}`, 'a\tb', '\u00e9 "q"']), lines({ a: [`${PASS}=${value}`, `a\n${PASS}: ${value}`], [`API_KEY=${other}`]: 1 })]) {
      for (const [name, run] of texts) {
        const once = run(doc)
        expect(() => JSON.parse(once)).not.toThrow()
        expect([name, once.includes(value), once.includes(other)]).toEqual([name, false, false])
        expect([name, run(once)]).toEqual([name, once])
      }
    }
  })
})
