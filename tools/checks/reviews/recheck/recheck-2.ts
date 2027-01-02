// Re-runs the inputs of three reviews. Modes: none (fast cases), probes, speed, speed-new. Prints verdict words only, never a value or redactor output.
import { readFileSync } from 'node:fs'

import { ROOTS as DIRS } from './versions.ts'
const VERS = Object.keys(DIRS)
const SEEDS = [11, 23, 47]

const j = (...p: string[]) => p.join('')
const W1 = j('pa', 'ss')
const WORD = W1 + j('wo', 'rd')
const WORD_UP = WORD.toUpperCase()
const TK = j('to', 'ken')
const TKU = j('TO', 'KEN')
const SC = j('se', 'cret')
const CK = j('Coo', 'kie: ses', 'sion=')
const AKN = j('API_', 'KEY')

let state = 1
const rnd = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const LOW = 'abcdefghijklmnopqrstuvwxyz'
const UP = LOW.toUpperCase()
const DIG = '23456789'
const pick = (set: string, n: number) => Array.from({ length: n }, () => set[Math.floor(rnd() * set.length)]).join('')
/** letters of both cases and digits, starts with a letter */
const mixed = (n: number) => {
  let out = pick(LOW, 1) + pick(UP, 1) + pick(DIG, 1)
  out += pick(LOW + UP + DIG, n - 3)
  return out
}
const low = (n: number) => pick(LOW, 1) + pick(LOW + DIG, n - 1)
const hex = (n: number) => 'a' + '7' + pick('0123456789abcdef', n - 2)
const num = (n: number) => '7' + pick('123456789', n - 1)

type Api = Record<string, (x: any) => { text?: string; value?: any; content?: any; hits: Record<string, number> }>

const load = async (ver: string): Promise<Api> => {
  const p = await import(`${DIRS[ver]}/core/patterns.ts`)
  const a = await import(`${DIRS[ver]}/core/ansi.ts`)
  return { redact: p.redact, redactText: p.redactText, redactJsonLine: p.redactJsonLine, redactDeep: p.redactDeep, redactBlocks: p.redactBlocks, redactAnsi: a.redactAnsi }
}

/** any 6-character piece of value (the whole when shorter) visible in out */
const seen = (out: string, value: string) => {
  const w = Math.min(6, value.length)
  for (let i = 0; i + w <= value.length; i++) if (out.includes(value.slice(i, i + w))) return true
  return false
}
const parses = (s: string) => {
  try {
    JSON.parse(s)
    return true
  } catch {
    return false
  }
}
const lineBroken = (input: string, out: string) => {
  const a = input.split('\n')
  const b = out.split('\n')
  if (parses(input)) return !parses(out)
  return a.some((l, i) => /^[[{]/.test(l) && parses(l) && !parses(b[i] ?? ''))
}

/** run one string entry point on a string input */
const call = (api: Api, fn: string, input: string): string => {
  if (fn === 'redactDeep') return api.redactDeep!(input).value as string
  if (fn === 'redactBlocks') return api.redactBlocks!([{ type: 'text', text: input }]).content[0].text
  return api[fn]!(input).text!
}
const SHORT: Record<string, string> = { redact: 'r', redactText: 'rT', redactJsonLine: 'rJL', redactDeep: 'rD', redactBlocks: 'rB', redactAnsi: 'rA' }

/** per function: hides / SHOWS, with +BROKEN when a JSON line stops parsing */
const leaks = (api: Api, fns: string[], input: string, secrets: string[]) => {
  const groups: Record<string, string[]> = {}
  for (const fn of fns) {
    let v: string
    try {
      const out = call(api, fn, input)
      v = secrets.map(s => (seen(out, s) ? 'SHOWS' : 'hides')).join('/') + (lineBroken(input, out) ? '+BROKEN' : '')
    } catch (e) {
      v = 'throws'
    }
    ;(groups[v] ??= []).push(SHORT[fn]!)
  }
  return Object.entries(groups).map(([v, f]) => `${v}(${f.join(',')})`).join(' ')
}
const STR = ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactBlocks']
const ALL = [...STR, 'redactAnsi']

type Case = { id: string; run: (api: Api) => string }
const cases = (): Case[] => {
  const out: Case[] = []
  const add = (id: string, run: (api: Api) => string) => out.push({ id, run })
  const v = mixed(13)
  const w = mixed(13)
  const h = hex(32)

  // controls: a visible value reads SHOWS, a name=value reads hides
  add('control-visible', api => leaks(api, ALL, `plain words ${v} here`, [v]))
  add('control-hidden', api => leaks(api, ALL, `${WORD}=${v}`, [v]))
  add('control-broken-detector', () => (lineBroken('{"a":"b"}', '{"a":"b}') ? 'BROKEN-detected' : 'detector-FAILED'))

  // ---- review c1b4f396 / e00e0906
  const deep = (api: Api, obj: any, key: string, secret: string) => {
    const r = api.redactDeep!(obj).value
    return seen(String(r[key]), secret) ? 'SHOWS' : 'hides'
  }
  const docs: Record<string, string> = {
    'written-nl': `{"a":"x\\n${WORD}=${v}"}`,
    'written-tab': `{"a":"x\\t${WORD}=${v}"}`,
    'written-quotes': `{"a":"${TKU}=\\"${v}\\""}`,
    nested: JSON.stringify({ a: { b: `x\n${WORD}=${v}` } }),
    array: JSON.stringify([`x\n${WORD}=${v}`]),
  }
  for (const [n, d] of Object.entries(docs))
    add(`R1-1.1 ${n}`, api => `rD-log=${deep(api, { [SC]: d, log: v }, 'log', v)} rJL=${leaks(api, ['redactJsonLine'], JSON.stringify({ [SC]: d, log: v }), [v])}`)
  for (const [n, pv] of [['quote-behind', v + '"'], ['plain', v]] as const) {
    add(`R1-1.2 ${n}`, api => {
      const data = `{"a":"${TKU}=\\"${v}\\""}`
      const obj = { data, log: v, [WORD]: pv }
      const r = api.redactDeep!(obj).value
      const inner = parses(data) && !parses(r.data) && r.data.includes('{') ? ' inner-doc-BROKEN' : ''
      return `rD-log=${seen(r.log, v) ? 'SHOWS' : 'hides'} rD-data=${seen(r.data, v) ? 'SHOWS' : 'hides'}${inner} rJL=${leaks(api, ['redactJsonLine'], JSON.stringify(obj), [v])}`
    })
  }
  add('R1-1.3', api => {
    const obj = { [WORD]: v, log: `{"m":"x\\t${TK}=${v}${w}"}` }
    const r = api.redactDeep!(obj).value
    const line = api.redactJsonLine!(JSON.stringify(obj)).text!
    return `rD-w=${seen(r.log, w) ? 'SHOWS' : 'hides'} rD-v-in-member=${seen(r[WORD], v) ? 'SHOWS' : 'hides'} rJL-w=${seen(line, w) ? 'SHOWS' : 'hides'}`
  })
  add('R1-1.4a', api => leaks(api, ['redact'], `f("<${WORD}:",${TK}="${v}")`, [v]))
  add('R1-1.4b', api => leaks(api, ['redact'], `s='<${WORD}=',${TK}='${v}'`, [v]))
  add('R1-1.4c', api => leaks(api, ['redact'], `echo ">${WORD}=";${TKU}="${v}" run`, [v]))
  add('R1-1.4d [v/w]', api => leaks(api, ['redact'], `<${WORD}="${w},${TK}="${v}"`, [v, w]))
  add('R1-1.4e blank-in-front', api => leaks(api, ['redact'], `f(" ${WORD}:",${TK}="${v}")`, [v]))
  add('R1-1.5', api => leaks(api, ['redactText'], `<${WORD}>${w}</${WORD}>\n{"m":"<${WORD}=${w}curl -u me:${v}"}`, [v]))
  add('R1-2.1', api => {
    const obj = { [`_gitlab_session x = '`]: h }
    const r = api.redactDeep!(obj).value
    return `rD=${seen(JSON.stringify(r), h) ? 'SHOWS' : 'hides'} rJL=${leaks(api, ['redactJsonLine'], JSON.stringify(obj), [h])}`
  })
  for (const [n, obj] of [['name-value', { name: '_gitlab_session', value: h }], ['array', { _gitlab_session: [h] }]] as const)
    add(`R1-2.2 ${n}`, api => `rD=${seen(JSON.stringify(api.redactDeep!(obj).value), h) ? 'SHOWS' : 'hides'} rJL=${leaks(api, ['redactJsonLine'], JSON.stringify(obj), [h])}`)
  for (const [n, obj] of [
    ['url-key', { [`https://auth:${v}@h.example/x`]: 'up' }],
    ['export-key', { [`export ${TKU}=${v} x`]: 'hello' }],
    ['mysql-key', { [`mysql --${WORD}=${v}`]: 'ok' }],
  ] as const)
    add(`R1-3.1 ${n}`, api => {
      const a = api.redactDeep!(obj)
      const b = api.redactDeep!(a.value)
      return `hits=${Object.keys(a.hits).length ? 'SOME' : 'none'} same-object=${a.value === obj} second-run-hits=${Object.keys(b.hits).length ? 'SOME' : 'none'}`
    })
  const words = ['inherit', 'required', 'modified', '12/14', '1.2.1', './a.ts', j('https:', '//h.example/a'), 'getToken()', j('self.', TK)]
  const names = [TK, 'pass', `${WORD}_s`, 'credential', `${TK}.ts`]
  add('R1-4.1 words-under-names', api => {
    const counts = names.map(n => {
      const gone = words.filter(x => api.redactDeep!({ [n]: x }).value[n] !== x).length
      const line = words.filter(x => !api.redactJsonLine!(JSON.stringify({ [n]: x })).text!.includes(JSON.stringify(x))).length
      return [gone, line]
    })
    return `hidden of ${words.length} per name [${names.join(' ')}]: rD=${counts.map(c => c[0]).join(',')} rJL=${counts.map(c => c[1]).join(',')}`
  })
  add('R1-4.1 corpus-shapes', api => {
    const shapes: [string, string, string][] = [
      ['6-letter-word/credential', 'credential', 'gemini'],
      ['cjk-sentence/token-key', `unexpected_${TK}`, '应为声明或语句。'],
      ['sha256/file-name', `3-${TK}-plan.json`, 'ab12'.repeat(16)],
      ['version/registry-auth', `registry-auth-${TK}`, '5.0.2'],
    ]
    return shapes.map(([label, n, x]) => `${label}=${api.redactDeep!({ [n]: x }).value[n] === x ? 'kept' : 'HIDDEN'}`).join(' ')
  })
  const kept = (api: Api, t: string) => (api.redact!(t).text === t ? 'kept' : 'HIDDEN')
  add('R1-4.2', api => [`r+="<b>${WORD.replace('p', 'P')}:"+e.pw+"</b>"`, `r+='<b>${WORD.replace('p', 'P')}:'+e+'</b>'`, `r+="<label>${TK.replace('t', 'T')}:"+e.pw+"</label>"`].map(t => kept(api, t)).join(' '))
  add('R1-4.3', api => [`<${SC}:Kind2Type/>`, `<${TK}:RequestV2 a="1">`, `<auth-${TK}:SecurityTokenReference/>`].map(t => kept(api, t)).join(' '))
  const T = TK.replace('t', 'T')
  const P = WORD.replace('p', 'P')
  add('R1-4.4', api =>
    ([['td', T, '2024-01-02'], ['b', j('Pa', 'ss'), '100.00%'], ['li', P, ' 8-16chars'], ['dt', SC.replace('s', 'S'), ' base64-encoded'], ['li', T, ' ' + j('https:', '//docs.example/a1b2')]] as const)
      .map(([tag, label, x]) => `<${tag}>${label}:${x}</${tag}>`)
      .concat(['a=>' + TK + '=' + 't2abcde'])
      .map(t => kept(api, t))
      .join(' '),
  )
  for (const [n, sep] of [['bracket', '>'], ['blank', ' ']] as const)
    add(`R1-6.1 ${n}`, api => {
      const t = `${sep}${WORD}=${v}\\u001b[0mhttps://u:${w}@h/p`
      const a = api.redactAnsi!(t).text!
      const b = api.redactAnsi!(a).text!
      return `run1 v=${seen(a, v) ? 'SHOWS' : 'hides'} w=${seen(a, w) ? 'SHOWS' : 'hides'} second-run=${a === b ? 'same' : /^\**$/.test(b) ? 'ALL-STARS' : 'DIFFERS'}`
    })

  // ---- review 1474769d
  const E = '\x1b'
  const gh = 'ghp_' + 'q' + low(35)
  const GH = gh.slice(0, 5) + 'k' + gh.slice(6)
  const npm = 'npm_' + low(36)
  const NPM = npm.slice(0, 7) + 'k' + npm.slice(8)
  const AK = 'AKIA' + 'Q' + pick(UP + DIG, 15)
  const HF = 'hf_' + 'qz' + 'k' + low(31)
  const host = low(30)
  add('control-tokens-whole', api => leaks(api, ALL, `x ${GH} ${NPM} ${AK} ${HF} y`, [GH, NPM, AK, HF]))
  add('R2-1 gh', api => leaks(api, STR, `x${E}[m${GH.slice(0, 5)}${E}[m${GH.slice(5)}://`, [GH.slice(5)]))
  add('R2-1 npm', api => leaks(api, STR, `${NPM.slice(0, 7)}${E}[m${NPM.slice(7)}${E}[mhttps://`, [NPM.slice(7)]))
  add('R2-1 hf', api => leaks(api, STR, `x${E}[m${HF.slice(0, 5)}${E}[m${HF.slice(5)}://`, [HF.slice(5)]))
  add('R2-1 akia', api => leaks(api, STR, `x${E}[m${AK.slice(0, 5)}${E}[m${AK.slice(5)}.${host}://h`, [AK.slice(5)]))
  add('R2-1 written-in-json', api => {
    const line = `{"a":"x\\u001b[m${GH.slice(0, 5)}\\u001b[m${GH.slice(5)}://"}`
    return leaks(api, ALL, line, [GH.slice(5)])
  })
  const B = String.raw`\u001b]\u001b\u001b`
  const mx = mixed(18)
  add('R2-2 token', api => leaks(api, ALL, `${GH.slice(0, 12)}${B}${GH.slice(12)}`, [GH.slice(12)]))
  add('R2-2 assignment', api => leaks(api, ALL, `${WORD}=${mx.slice(0, 7)}${B}${mx.slice(7)}`, [mx.slice(7)]))
  add('R2-2 json-line', api => leaks(api, ALL, `{"b":"${GH.slice(0, 12)}${String.raw`\u001b]8;;h\u001b\u001b`}${GH.slice(12)}"}`, [GH.slice(12)]))
  const hx = hex(32)
  for (const [n, t] of [
    ['object', `{"a":"curl x\\n'${AKN}=${mx}'\\n' -b session=${hx}'"}`],
    ['list', `["curl x\\n'${AKN}=${mx}'\\n' -b session=${hx}'"]`],
    ['in-string', JSON.stringify({ d: `{"a":"curl x\\n'${AKN}=${mx}'\\n' -b session=${hx}'"}` })],
    ['redactText-shape', `{"a":"curl \\\\\\r\\n''\\n'${WORD}: ${mx}'\\n' --cookie session=${hx}'"}`],
  ] as const)
    add(`R2-3 ${n}`, api => `${parses(t) ? '' : 'INPUT-NOT-JSON '}hex=${leaks(api, ['redactText', 'redactJsonLine', 'redact', 'redactDeep'], t, [hx])}`)
  const count = (out: string, s: string) => out.split(s).length - 1
  // a value hidden in part counts as 0 whole copies, so look for a 6-character piece too
  const part = (out: string, s: string) => (count(out, s) === 0 && seen(out, s) ? ' PARTLY' : '')
  const occ = (api: Api, fns: string[], input: string, s: string) =>
    fns
      .map(fn => {
        try {
          const o = call(api, fn, input)
          return `${SHORT[fn]}=${count(o, s)}/${count(input, s)}${part(o, s)}${lineBroken(input, o) ? '+BROKEN' : ''}`
        } catch {
          return `${SHORT[fn]}=throws`
        }
      })
      .join(' ')
  const n17 = num(17)
  const n11 = num(11)
  const m11 = '8' + num(10)
  add('R2-4 same-line N17', api => occ(api, STR, `{"${CK}":${n17},"a":${n17},"b":1}`, n17))
  add('R2-4 other-line N17', api => occ(api, STR, `{"${CK}":${n17},"b":1}\n{"a":${n17},"b":1}`, n17))
  add('R2-4 same-line N11', api => occ(api, STR, `{"${CK}":${n11},"a":${n11},"b":1}`, n11))
  for (const [n, name, pre] of [['pw', WORD, ''], ['tk', TK, ''], ['key', 'api_key', ''], ['x-pw', WORD, 'x '], ['curl-b', WORD, 'curl -b ']] as const)
    add(`R2-5A ${n}`, api => occ(api, [...STR, 'redactAnsi'], `["${pre}${name}=",${n11},"y"]`, n11))
  add('R2-5A in-string', api => occ(api, ['redactDeep', 'redactJsonLine'], JSON.stringify({ d: `["${WORD}=",${n11},"y"]` }), n11))
  add('R2-5B cookie-number', api => occ(api, STR, `[["${CK}",${n11},"${WORD}=",${m11},"y"]]`, n11))
  add('R2-5B password-number', api => occ(api, STR, `[["${CK}",${n11},"${WORD}=",${m11},"y"]]`, m11))
  const weak = 'q7' + pick(LOW, 3) + 'R4' + pick(LOW, 2)
  const slug = j(pick(LOW, 5), '-', pick(LOW, 4), '-', pick(LOW, 5))
  for (const [n, s] of [['weak', weak], ['slug', slug]] as const)
    for (const [m, tail] of [['', ''], ['+second-line', `\n["${s}"]`]] as const)
      add(`R2-6 ${n}${m}`, api => {
        const t = String.raw`{"a":"\u001b[m\\\n\"` + `${AKN}=${s}` + String.raw`\"\n` + s + '"}' + tail
        const o = api.redactText!(t).text!
        return `${parses(t.split('\n')[0]!) ? '' : 'INPUT-NOT-JSON '}copies-left=${count(o, s)}/${count(t, s)}${part(o, s)}${lineBroken(t, o) ? ' BROKEN' : ''}`
      })
  const LET = pick(LOW + UP, 18)
  add('R2-7', api => {
    const t = String.raw`["{\"a\":\"\\\"` + `${TK}=${LET}` + String.raw`\\\\\\\\\\\"\\n` + LET + String.raw`\\\"\"}"]`
    const innerOk = parses(t) && parses(JSON.parse(t)[0])
    const o = api.redactText!(t).text!
    const outer = parses(o)
    const inner = outer && parses(JSON.parse(o)[0])
    return `${innerOk ? '' : 'INPUT-NOT-JSON '}outer=${outer ? 'whole' : 'BROKEN'} inner=${inner ? 'whole' : 'BROKEN'} copies-left=${count(o, LET)}/${count(t, LET)}${part(o, LET)}`
  })

  // ---- review 290c585f
  const b21 = mixed(21)
  const g = j('gl', 'dt-')
  const d = j('dop', '_v1_')
  for (const [n, t, pre] of [
    ['plus', `f("${TK}", "${g}" + "${b21}")`, g],
    ['glued', `f("${TK}", "${g}""${b21}")`, g],
    ['comma', `f("${TK}", "${g}", "${b21}")`, g],
    ['line-end', `f("${TK}", "${d}\n${b21}")`, d],
  ] as const)
    add(`R3-noteA ${n}`, api => {
      const o = api.redact!(t).text!
      return `body=${seen(o, b21) ? 'SHOWS' : 'hides'} beginning=${o.includes(pre) ? 'shows' : 'hidden'}`
    })
  add('R3-noteB long-alternation', api => {
    const alt = (n: number) => `(?:${Array(n).fill(g).join('|')})`
    return [alt(2), alt(100), alt(8000)].map(a => `len${a.length}=${api.redact!(`f("${TK}", "${a}")`).text!.includes(a) ? 'stays' : 'hidden'}`).join(' ')
  })
  add('R3-doc4a values', api => ['gldt- a', g + '*'.repeat(8), g + 'x'.repeat(8), g + '.'.repeat(11), 'ok', 'ab', '1234567'].map(x => (api.redact!(`f("${TK}", "${x}")`).text!.includes(x) ? 'stays' : 'hidden')).join(','))
  add('R3-doc4b', api => {
    const alt = `${d}|${j('doo', '_v1_')}`
    const t = `${TKU}="${alt}"\nf("${TK}", "${alt}")`
    const lines = api.redact!(t).text!.split('\n')
    const alone = api.redact!(`f("${TK}", "${alt}")`).text!.includes(alt)
    return `assignment-line=${lines[0]!.includes(alt) ? 'stays' : 'hidden'} call-copy=${lines[1]!.includes(alt) ? 'stays' : 'hidden'} call-alone=${alone ? 'stays' : 'hidden'}`
  })
  return out
}

const sourceChecks = () => {
  for (const ver of ['NEW', 'BEFORE']) {
    const src = readFileSync(`${DIRS[ver]}/core/patterns.ts`, 'utf8')
    console.log(`R3-noteC source ${ver}: repeated-group-of-PREFIX_FORM=${src.includes('(?:\\|${PREFIX_FORM})*') ? 'present' : 'absent'}`)
    console.log(`R3-list-comment source ${ver}: says-provider-token-rules=${src.includes('The fixed beginnings of the rules for provider tokens')}`)
  }
}

const cpu = (fn: () => void) => {
  const a = process.cpuUsage()
  fn()
  const b = process.cpuUsage(a)
  return Math.round((b.user + b.system) / 1000)
}

const [mode, ver, extra, size] = process.argv.slice(2)
if (mode === 'child') {
  const api = await load(ver!)
  const res: Record<string, string> = {}
  for (const seed of SEEDS) {
    state = seed
    for (const c of cases()) {
      let v: string
      try {
        const t0 = Date.now()
        v = c.run(api)
        if (Date.now() - t0 > 500) console.error(`slow ${c.id} ${Date.now() - t0}ms`)
      } catch (e) {
        v = `throws ${(e as Error).name}`
      }
      res[c.id] = res[c.id] === undefined || res[c.id] === v ? v : res[c.id]!.includes(v) ? res[c.id]! : `${res[c.id]} ~SEEDS-DIFFER~ ${v}`
    }
  }
  console.log(JSON.stringify(res))
} else if (mode === 'child52') {
  const api = await load(ver!)
  api.redactDeep!({ a: 'b' })
  const text = (kb: number) => 'abc.def,'.repeat((kb * 1024) / 8)
  const shapes: [string, (n: number) => unknown, number[]][] = [
    ['text-KB', n => ({ [WORD]: text(n) }), [64, 128]],
    ['members', n => Array.from({ length: n }, (_, i) => ({ [WORD]: `Ab${i}cdefgh9` })), [1600, 3200]],
    ['quotes', n => ({ [WORD]: '"'.repeat(n) }), [32000, 64000]],
  ]
  const res = shapes.map(([label, make, sizes]) => `${label} ` + sizes.map(n => {
    const input = make(n)
    return `${n}:${cpu(() => api.redactDeep!(input))}ms`
  }).join(' '))
  console.log(res.join('; '))
} else if (mode === 'child51') {
  const api = await load(ver!)
  const obj = { auth: '\\'.repeat(Number(size)) }
  const line = JSON.stringify(obj)
  console.log(`${cpu(() => (extra === 'redactDeep' ? api.redactDeep!(obj) : api.redactJsonLine!(line)))}ms-cpu`)
} else if (mode === 'extra') {
  const api = await load(ver!)
  state = 11
  const v = mixed(13)
  const w = mixed(13)
  const out: string[] = []
  const vis = (o: string, s: string) => (seen(o, s) ? 'SHOWS' : 'hides')
  // 1.1 with a written tab: which name before the sign, which name over the document
  for (const [n, key, outer] of [['pw/secret', WORD, SC], ['tk/secret', TK, SC], ['TK/secret', TKU, SC], ['pw/neutral', WORD, 'd'], ['tk/neutral', TK, 'd']] as const) {
    const obj = { [outer]: `{"a":"x\\t${key}=${v}"}`, log: v }
    out.push(`1.1-tab ${n}: rD=${vis(api.redactDeep!(obj).value.log, v)} rJL-log=${vis(JSON.parse(api.redactJsonLine!(JSON.stringify(obj)).text!).log, v)}`)
  }
  out.push(`1.1-tab inner-only redactJsonLine: ${vis(api.redactJsonLine!(`{"a":"x\\t${WORD}=${v}"}`).text!, v)}`)
  out.push(`1.4d without-bracket: w=${vis(api.redact!(`${WORD}="${w},${TK}="${v}"`).text!, w)}`)
  out.push(`1.4e without-call: v=${vis(api.redact!(`x " ${WORD}:",${TK}="${v}"`).text!, v)}`)
  out.push(`1.5 without-first-line: v=${vis(api.redactText!(`{"m":"<${WORD}=${w}curl -u me:${v}"}`).text!, v)}`)
  // 2-7: which of the two copies is left
  const LET = pick(LOW + UP, 18)
  const t7 = String.raw`["{\"a\":\"\\\"` + `${TK}=${LET}` + String.raw`\\\\\\\\\\\"\\n` + LET + String.raw`\\\"\"}"]`
  const o7 = JSON.parse(JSON.parse(api.redactText!(t7).text!)[0]).a as string
  out.push(`2-7: behind-name=${o7.split('\n')[0]!.includes(LET) ? 'SHOWS' : 'hides'} copy=${o7.split('\n')[1]?.includes(LET) ? 'SHOWS' : 'hides'}`)
  // redactAnsi on JSON lines: what is broken
  const gh = 'ghp_' + 'qwert' + 'k' + low(30)
  const shape = (line: string) => {
    const r = api.redactAnsi!(line)
    const o = r.text!
    const diff = [...line].filter((c, i) => o[i] !== c && o[i] === '*')
    return `parses=${parses(o)} same-length=${o.length === line.length} backslashes-starred=${diff.filter(c => c === '\\').length} quotes-starred=${diff.filter(c => c === '"').length} hits=${Object.keys(r.hits).join('+')}`
  }
  out.push(`2-1 rA: ${shape(`{"a":"x\\u001b[m${gh.slice(0, 5)}\\u001b[m${gh.slice(5)}://"}`)}`)
  out.push(`2-2 rA: ${shape(`{"b":"${gh.slice(0, 12)}${String.raw`\u001b]8;;h\u001b\u001b`}${gh.slice(12)}"}`)}`)
  const t6 = `>${WORD}=${v}\\u001b[0mhttps://u:${w}@h/p`
  const second = api.redactAnsi!(api.redactAnsi!(t6).text!)
  out.push(`6-1 second-run hits=${Object.keys(second.hits).join('+') || 'none'}`)
  // 1.1: is the value hidden inside the document itself, and is it a matter of the tab alone
  for (const [n, esc] of [['nl', '\\n'], ['tab', '\\t'], ['cr', '\\r']] as const) {
    for (const m of [13, 24]) {
      const u = mixed(m)
      const doc = `{"a":"x${esc}${WORD}=${u}"}`
      const r = api.redactDeep!({ d: doc, log: u }).value
      out.push(`1.1 ${n} len=${m}: in-document=${vis(r.d, u)} in-log=${vis(r.log, u)}`)
    }
  }
  console.log(out.join('\n'))
} else if (mode === 'child-bs') {
  const api = await load(ver!)
  api.redact!('x')
  console.log(`${cpu(() => api.redact!((extra === 'no-word' ? 'abcd ' : 'auth ') + '\\'.repeat(Number(size))))}ms-cpu`)
} else if (mode === 'child-re') {
  const src = readFileSync(`${DIRS.NEW}/core/credential-files.ts`, 'utf8')
  const lit = /^const DOCKER_AUTH = \/(.*)\/g$/m.exec(src)![1]!
  const text = '\\'.repeat(Number(size))
  console.log(`${cpu(() => [...text.matchAll(new RegExp(lit, 'g'))])}ms-cpu`)
} else {
  const started = Date.now()
  const child = (args: string[], ms: number) => {
    const r = Bun.spawnSync([process.execPath, import.meta.path, ...args], { timeout: ms, killSignal: 'SIGKILL', stdout: 'pipe', stderr: 'pipe' })
    if (r.success) return r.stdout.toString().trim()
    if (r.signalCode) return `did not end in ${ms / 1000}s wall`
    return `CHILD-FAILED ${r.stderr.toString().split('\n').filter(l => /error/i.test(l)).slice(0, 2).join(' ').replace(/[A-Za-z0-9]{12,}/g, '<v>')}`
  }
  if (mode === 'speed') {
    for (const v of VERS) console.log(`R1-5.2 ${v} ${child(['child52', v], 12000)}`)
    for (const n of ['49152', '49200'])
      for (const fn of ['redactDeep', 'redactJsonLine'])
        for (const v of VERS) console.log(`R1-5.1 ${fn} n=${n} ${v} ${Date.now() - started > 44000 ? 'not run (time budget)' : child(['child51', v, fn, n], 2500)}`)
    for (const n of ['8000', '16000', '32000']) {
      for (const v of ['NEW', 'BEFORE']) console.log(`NEW-pass redact of word-auth+backslashes n=${n} ${v} ${Date.now() - started > 44000 ? 'not run (time budget)' : child(['child-bs', v, '-', n], 2500)}`)
      console.log(`control redact of backslashes without the word n=${n} NEW ${Date.now() - started > 44000 ? 'not run (time budget)' : child(['child-bs', 'NEW', 'no-word', n], 2500)}`)
      console.log(`NEW-pass DOCKER_AUTH alone n=${n} ${Date.now() - started > 44000 ? 'not run (time budget)' : child(['child-re', '-', '-', n], 2500)}`)
    }
  } else if (mode === 'speed-new') {
    for (const n of ['12300', '24600', '49200']) console.log(`R1-5.1 redactDeep n=${n} NEW ${Date.now() - started > 30000 ? 'not run (time budget)' : child(['child51', 'NEW', 'redactDeep', n], 15000)}`)
  } else if (mode === 'probes') {
    for (const v of VERS) for (const line of child(['extra', v], 10000).split('\n')) console.log(`${v} | ${line}`)
  } else {
    const all: Record<string, Record<string, string>> = {}
    const failed: string[] = []
    for (const v of VERS) {
      const text = child(['child', v], 11000)
      try {
        all[v] = JSON.parse(text)
      } catch {
        failed.push(`${v}: ${text}`)
        all[v] = {}
      }
    }
    for (const f of failed) console.log(`LOAD ${f}`)
    for (const id of Object.keys(all.NEW ?? {})) console.log(`${id} | ${VERS.map(v => `${v}: ${all[v]![id] ?? 'n/a'}`).join(' | ')}`)
    sourceChecks()
    const differing = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter(id => a[id] !== b[id])
    const planted = { ...all.BEFORE, 'control-hidden': 'planted difference' }
    console.log(`compare NEW/BEFORE: ids=${Object.keys(all.NEW ?? {}).length} differing=${differing(all.NEW ?? {}, all.BEFORE ?? {}).length} planted-difference-found=${differing(all.NEW ?? {}, planted).includes('control-hidden')}`)
  }
  console.log(`done in ${Math.round((Date.now() - started) / 1000)}s`)
}
