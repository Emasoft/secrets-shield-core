// Re-runs the findings of old reviews. Values are made up at run time and never printed.
// bun recheck-1.ts             all light cases, one line each
// bun recheck-1.ts t1 <VER>    redactDeep on many copies (heavy), one version
// bun recheck-1.ts speed <VER> timings at two sizes, one version
// node recheck-1.ts node <VER> the large cases on Node, after: bun build <root>/core/patterns.ts --target=node --outfile nodebuild/<VER>.mjs
// The finding of review-fc661667 needs an existing redaction mark as input and is not in this program.

import { ROOTS } from './versions.ts'

let seed = 0x5eed17
const rnd = (n: number): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n }
const pick = (set: string, n: number): string => Array.from({ length: n }, () => set[rnd(set.length)]!).join('')
const UP = 'QWZXVKHJ', LOW = 'qwzxvkhj', DIG = '2345679'
const mixed = (n: number): string => { let s = ''; for (let i = 0; i < n; i++) { const set = [UP, LOW, DIG][i % 3]!; s += set[rnd(set.length)] } return s }

// WHY in two parts: a commit hook takes a line with both for a URL with a real password.
const URL_START = 'https://' + 'u:', URL_END = '@' + 'h.io'
const PW = 'pass' + 'word', TK = 'to' + 'ken', KEYN = 'API_' + 'KEY'
const a = 'm' + mixed(9)
const r = 'Z' + mixed(7)
const v = 'y' + mixed(13)
const num = 7391000 + rnd(900)
const B64 = UP + LOW + DIG
const gh = (): string => 'gh' + 'p_' + pick(B64, 36)
const t1g = gh(), t2g = gh()
const hf = 'h' + 'f_' + pick(UP + LOW, 34)
const aws = 'AK' + 'IA' + pick(UP + '234567', 16)
const jwt = 'ey' + 'J' + pick(B64, 17) + '.' + 'ey' + 'J' + pick(B64, 27) + '.' + pick(B64, 29)
const sk = 's' + 'k-' + pick(B64, 48)
const skl = 's' + 'k_live_' + pick(B64, 24)
const card = '4' + '111' + '1'.repeat(12)

type Mod = Record<string, any>
async function load(ver: string): Promise<Mod> {
  const root = ROOTS[ver]!
  const p = await import(root + '/core/patterns.ts')
  const an = await import(root + '/core/ansi.ts')
  const pl = await import(root + '/core/pipeline.ts')
  return { ...p, redactAnsi: an.redactAnsi, redactAll: pl.redactAll }
}

const total = (h: Record<string, number>): number => Object.values(h).reduce((x, y) => x + y, 0)
const parses = (s: string): boolean => { try { JSON.parse(s); return true } catch { return false } }

function call(m: Mod, fn: string, input: any): { out: any; hits: Record<string, number> } {
  if (fn === 'redactDeep') { const o = m.redactDeep(input); return { out: o.value, hits: o.hits } }
  if (fn === 'redactBlocks') { const o = m.redactBlocks([{ type: 'text', text: input }]); return { out: o.content[0].text, hits: o.hits } }
  if (fn === 'redactAll') { const o = m.redactAll(input, []); return { out: o.text, hits: o.hits } }
  const o = m[fn](input)
  return { out: o.text, hits: o.hits }
}

// Each check answers '' when all is well and a short label otherwise.
type Check = (out: any, hits: Record<string, number>, input: any) => string
const hides = (label: string, part: string, at?: (o: any) => string): Check => (o) => {
  const s = at ? at(o) : typeof o === 'string' ? o : JSON.stringify(o)
  return s.includes(part) ? 'shows ' + label : ''
}
const json: Check = (o, _h, input) => (parses(input) && !parses(o) ? 'BROKEN' : '')
const jsonMember = (key: string): Check => (o) => (parses(o[key]) ? '' : 'BROKEN ' + key)

function run(m: Mod, fns: string[], input: any, checks: Check[]): string {
  const by = new Map<string, string[]>()
  for (const fn of fns) {
    let res: string
    try {
      const { out, hits } = call(m, fn, input)
      res = checks.map((c) => c(out, hits, input)).filter(Boolean).join(', ') || 'ok'
    } catch (e: any) { res = 'THROW ' + e.constructor.name + ' ' + String(e.message).slice(0, 40) }
    by.set(res, [...(by.get(res) ?? []), fn.replace('redact', '') || 'redact'])
  }
  if (by.size === 1) return [...by.keys()][0]!
  return [...by].map(([res, list]) => `${res} [${list.join(',')}]`).join('; ')
}

async function light(): Promise<void> {
  const mods: Record<string, Mod> = {}
  for (const ver of Object.keys(ROOTS)) mods[ver] = await load(ver)
  // PLANT: a version that hides nothing; every leak check must fire on it.
  const same = (x: string) => ({ text: x, hits: {} })
  mods.PLANT = { redact: same, redactText: same, redactJsonLine: same, redactAnsi: same, redactAll: same, redactDeep: (x: any) => ({ value: x, hits: {} }), redactBlocks: (c: any) => ({ content: c, hits: {} }) }

  const line = (id: string, fns: string[], input: any, checks: Check[]): void => {
    console.log(`${id} | ${Object.entries(mods).map(([ver, m]) => `${ver}: ${run(m, fns, input, checks)}`).join(' | ')}`)
  }
  const x = (o: any): string => o.x
  const all4 = ['redact', 'redactText', 'redactDeep', 'redactAll']
  const six = ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactAnsi', 'redactBlocks']
  const text4 = ['redact', 'redactText', 'redactBlocks', 'redactAll']

  console.log('plant-broken-json: ' + (json('{"a":1', {}, '{"a":1}') || 'NOT SEEN'))

  // review faf6dffa
  line('T1-small', ['redactDeep'], { log: `${KEYN}=${a}`, x: (a + r.slice(0, 4)).repeat(2000), [PW]: a + r.slice(0, 4) }, [hides('rest in x', r.slice(0, 4), x)])
  line('L1', ['redactDeep'], { log: `${KEYN}=${a}`, x: `["${PW}=",${num},"y","${a}${r}"]`, [PW]: a + r }, [hides('rest in x', r, x), jsonMember('x')])
  line('L1-two-lines', ['redactDeep'], { log: `${KEYN}=${a}`, x: `["${PW}=",${num},"y"]\n${a}${r}`, [PW]: a + r }, [hides('rest in x', r, x)])
  const rest = 'Q' + mixed(7)
  for (const sign of ['$', '<', '>', '+'])
    line(`L2 sign ${sign}`, ['redactDeep'], { log: `${KEYN}=${a}`, [PW]: a + sign + rest, z: a + sign + rest }, [hides('rest', rest)])
  line('L2-two-char-rest', ['redactDeep'], { log: `${KEYN}=${a}`, [PW]: a + 'k9', z: a + 'k9' }, [hides('2-char rest', ']k9')])
  const l3: any = { [PW]: a + r, q: `${KEYN}=${a}`, x: `${a}${r}\x1b[0m Bearer ${v}`, log: `${PW}=${a}${r}` }
  line('L3', ['redactDeep'], l3, [hides('rest in x', r, x)])
  const { log: _drop, ...l3control } = l3
  line('L3-control-without-log', ['redactDeep'], l3control, [hides('rest in x', r, x)])
  line('L4a', ['redactDeep'], { [PW]: a + r, x: `${a}\x1b[31m${r} ${KEYN}=${v}` }, [hides('head in x', a, x), hides('rest in x', r, x)])
  line('L4b', ['redactDeep'], { log: `API_${TK.toUpperCase()}=${a}`, cred: `${URL_START}${a}\t${r}${URL_END}`, x: `${a}\\t${r}` }, [hides('rest in x', r, x)])
  const behind = (word: string) => (o: any): string => { const s = typeof o === 'string' ? o : JSON.stringify(o); return s.slice(s.indexOf(word)) }
  line('L5 sshpass', all4, `${URL_START}W4\\n${r}${URL_END} sshpass -pnW4\\n${r}`, [hides('rest behind tool pw', r, behind('sshpass'))])
  line('L5 mysql', all4, `${URL_START}W4\\t${r}${URL_END} mysql -ptW4\\t${r}`, [hides('rest behind tool pw', r, behind('mysql'))])

  const d1 = `{"${t1g}":["Cookie: session=",7],"${t2g}":3}`
  line('D1 two tokens one kind', text4, d1, [json, hides('token', t1g)])
  line('D1 two kinds (control)', text4, `{"${t1g}":["Cookie: session=",7],"${aws}":3}`, [json])
  const d2a = `intro\n[{\n  "a": 1,\n  "b": ["${PW}=",${num},"y"]\n}]\noutro`
  const numberShows: Check = (o) => (o.includes(String(num)) ? 'number shows' : '')
  line('D2a block ending }]', ['redactText', 'redact'], d2a, [(o) => (parses(o.slice(o.indexOf('[{'), o.lastIndexOf('}]') + 2)) ? '' : 'block BROKEN'), numberShows])
  const d2b = JSON.stringify({ log: `start\n["${PW}=",${num},"y"]\nend` })
  line('D2b document line in a string', ['redactText', 'redact'], d2b, [json, (o) => { if (!parses(o)) return ''; return parses(JSON.parse(o).log.split('\n')[1]) ? '' : 'inner line BROKEN' }, numberShows])
  for (const n of [7, 8]) {
    const open = Array.from({ length: n }, (_, i) => ' '.repeat(i) + '[INFO] a').join('\n')
    const pad = ' '.repeat(n + 2)
    const d3 = `${open}\n${pad}{\n${pad}  "b": ["${PW}=",${num},"y"]\n${pad}}`
    line(`D3 ${n} open lines`, ['redact', 'redactText'], d3, [(o) => (parses(o.slice(o.indexOf(pad + '{'))) ? '' : 'block BROKEN'), numberShows])
  }

  // review c96a36d0
  const E = '\\e'
  const f1 = `see ${E}]8;;h${E}\\${jwt.slice(0, 9)}${E}(B${jwt.slice(9)} end`
  line('F1 plain', six, f1, [hides('jwt', jwt.slice(12, 40))])
  line('F1 in JSON', six.filter((f) => f !== 'redactDeep'), JSON.stringify({ a: f1 }), [hides('jwt', jwt.slice(12, 40)), json])
  line('F1 cut by \\e[m in JSON', ['redact', 'redactAnsi', 'redactJsonLine'], JSON.stringify({ a: `see ${E}]8;;h${E}\\${jwt.slice(0, 9)}${E}[m${jwt.slice(9)} end` }), [hides('jwt', jwt.slice(12, 40)), json])
  const U = '\\u001b'
  const f2 = `${PW}=${hf.slice(0, 30)}${U}]8;;h${U}${U}\\\\${hf.slice(30)} end`
  line('F2 named', ['redact', 'redactText', 'redactAnsi'], f2, [hides('first piece of token', hf.slice(5, 28)), hides('second piece', hf.slice(30))])
  for (const cut of [10, 20, 28]) line(`F2 named cut at ${cut}`, ['redact', 'redactText', 'redactAnsi'], `${PW}=${hf.slice(0, cut)}${U}]8;;h${U}${U}\\\\${hf.slice(cut)} end`, [hides('first piece', hf.slice(3, cut)), hides('second piece', hf.slice(cut))])
  line('F2 bare, real ESC', ['redact', 'redactText', 'redactAnsi'], `see ${t1g.slice(0, 20)}\x1b]8;;h\x1b\x1b\\${t1g.slice(20)} end`, [hides('first piece', t1g.slice(4, 20)), hides('second piece', t1g.slice(20))])
  line('F2 bare', ['redact', 'redactText', 'redactAnsi'], `see ${t1g.slice(0, 20)}${U}]8;;h${U}${U}\\\\${t1g.slice(20)} end`, [hides('first piece', t1g.slice(4, 20)), hides('second piece', t1g.slice(20))])
  line('F2 link broken by link', ['redact', 'redactText', 'redactAnsi'], `see ${t1g.slice(0, 20)}${U}]8;;h${U}${U}]8;;h\\u0007 end`, [hides('first piece', t1g.slice(4, 20))])
  for (const esc of ['\\n', '\\t', '\\r', '\\/', '\\u0041'])
    line(`F3 ${esc}`, ['redact', 'redactText', 'redactJsonLine'], `{"a":"${t1g}${U}]8;;${U}${esc}"}`, [json, hides('token', t1g)])
  for (const [label, n] of [['8 digits', String(num * 10 + 3)], ['15 digits', '739' + String(num) + '51846']] as const)
    line(`F4 ${label}`, ['redact', 'redactText', 'redactBlocks', 'redactAnsi'], `["curl -u me:",${n},"${TK}=",${n},"y"]`, [(o) => { const c = o.split(n).length - 1; return c ? `shows ${c} of 2 copies (${o.includes('me:",' + n) ? 'first' : 'not first'})` : '' }])
  for (const n of ['404', '-12'])
    line(`N1 number ${n.length} chars`, ['redact', 'redactText', 'redactJsonLine'], `["${PW}=",${n},"y"]`, [(o) => (o.includes(n) ? 'number shows' : ''), json])
  // L5 again: each form must keep the tool word (so the check is not empty) and hide the rest behind it.
  for (const len of [6, 8, 16]) {
    const tail = 'Z' + mixed(len - 1)
    for (const [tool, opt, sep] of [['sshpass', 'sshpass -pn', '\\n'], ['mysql', 'mysql -pt', '\\t'], ['docker', 'docker login -pn', '\\n']] as const) {
      const reaches: Check = (o) => { const s = typeof o === 'string' ? o : JSON.stringify(o); const at = s.indexOf(tool); if (at < 0) return 'tool word gone'; const end = s.slice(at); if (end.includes(tail)) return 'shows rest behind tool pw'; return /-p\[[^\]]*\]/.test(end) ? '' : 'no mark behind the option' }
      line(`L5 ${tool} rest ${len}`, all4, `${URL_START}W4${sep}${tail}${URL_END} ${opt}W4${sep}${tail}`, [reaches])
    }
  }
  line('L2-two-char-rest, whole value', ['redactDeep'], { log: `${KEYN}=${a}`, [PW]: a + 'k9', z: a + 'k9' }, [hides('whole value', a + 'k9'), hides('10-char head', a), hides('2-char rest', ']k9')])
  const n2 = `{"a":"${KEYN}://user:@host${U}(B${aws.slice(0, 10)}${U}(B${U}[m${aws.slice(10)}://user:","n":1}`
  line('N2 count', ['redact', 'redactText', 'redactJsonLine'], n2, [(o, h, input) => `count ${total(h)}, new opening brackets ${o.split('[').length - input.split('[').length}`, hides('key', aws.slice(10))])
  for (const [label, key] of [['sk-', sk.slice(0, 26)], ['sk_live', skl.slice(0, 26)]] as const)
    line(`N3 ${label}`, ['redactAnsi'], `{"a":"@host${U}[01;31m${key}${U}]8;;h${U}\\\\https://user:","n":1}`, [(_o, h) => (h['ansi-unlocated'] ? 'masks whole text' : ''), hides('key', key)])
  // N4: no exact input in the review, so a set of shapes; the label is how many break.
  const n4: string[] = []
  for (const cmd of ['mysql -p', 'mysql -u root -p', 'curl -u me:'])
    for (const open of [`${PW}: "`, `${PW}: "zz`, `${PW}: 'zz`, `${PW}:"`, `${PW}: ${a} "`, `x ${PW}: \\"`]) {
      n4.push(JSON.stringify({ a: open, b: JSON.stringify({ c: [cmd, num] }) }))
      n4.push(JSON.stringify({ b: JSON.stringify({ a: open, c: [cmd, num] }) }))
      n4.push(JSON.stringify({ b: JSON.stringify([open, cmd, num, 'y']) }))
      n4.push(JSON.stringify({ a: open, b: JSON.stringify([cmd, num, 'y']) }))
      n4.push(JSON.stringify({ a: open, b: JSON.stringify({ c: cmd, n: num }) }))
      n4.push(JSON.stringify({ a: open, b: JSON.stringify({ c: `${cmd} ${num}` }) }))
      n4.push(JSON.stringify({ a: open, b: JSON.stringify([`${cmd} `, num, `" ${TK}`]) }))
    }
  for (const fn of ['redact', 'redactText', 'redactJsonLine']) {
    console.log(`N4 ${fn} (${n4.length} shapes) | ` + Object.entries(mods).map(([ver, m]) => {
      let outer = 0, inner = 0, thrown = 0
      for (const input of n4) {
        try {
          const o = call(m, fn, input).out
          if (!parses(o)) outer++
          else if (!parses(JSON.parse(o).b)) inner++
        } catch { thrown++ }
      }
      return `${ver}: outer broken ${outer}, inner broken ${inner}, throw ${thrown}`
    }).join(' | '))
  }
  line('N5 member name', ['redactDeep'], { [PW]: 'hunt' + 'er' + 'two9' }, [hides('value', 'ertwo9')])
  const broken = `${U}]8;;h${U}]8;;h\\u0007`
  line('N6 README', ['redact', 'redactText'], `${TK}: ${broken}@h/https://u:README.md`, [(o) => (o.includes('README.md') ? '' : 'hides README.md')])
  line('N6 npm run', ['redact', 'redactText'], `${PW}=https://examp${broken}\\x1b[mnpm run`, [(o) => (o.includes('npm run') ? '' : 'hides npm')])

  // N6 again, with more forms of a broken link before a whole one.
  const opened = [`${U}]8;;h`, `${U}]8;;`, '\\e]8;;h', '\x1b]8;;h']
  const wholeLinks = [`${U}]8;;h${U}\\\\`, `${U}]8;;h\\u0007`, '\\e]8;;h\\e\\', '\x1b]8;;h\x07', '\x1b]8;;h\x1b\\']
  for (const [label, head, tail, word] of [['README', `${TK}: `, '@h/https://u:README.md', 'README.md'], ['npm', `${PW}=https://examp`, '\\x1b[mnpm run', 'npm run']] as const) {
    const inputs = opened.flatMap((b) => wholeLinks.flatMap((w) => [head + b + w + tail, head + w + b + tail, head + b + b + tail]))
    for (const fn of ['redact', 'redactText'])
      console.log(`N6 ${label} ${fn}, ${inputs.length} forms, how many lose the ordinary word | ` + Object.entries(mods).map(([ver, m]) => `${ver}: ${inputs.filter((i) => !call(m, fn, i).out.includes(word)).length}`).join(' | '))
  }
  // what redactAnsi does to the F1 line of JSON
  console.log('F1 JSON redactAnsi hit kinds | ' + Object.entries(mods).map(([ver, m]) => `${ver}: ${Object.keys(call(m, 'redactAnsi', JSON.stringify({ a: f1 })).hits).join('+') || 'none'}`).join(' | '))
  // L4a variants: member behind the string, and no hit of its own in the string
  line('L4a member behind', ['redactDeep'], { x: `${a}\x1b[31m${r} ${KEYN}=${v}`, [PW]: a + r }, [hides('rest in x', r, x)])
  line('L4a no own hit', ['redactDeep'], { [PW]: a + r, x: `${a}\x1b[31m${r} end` }, [hides('head in x', a, x), hides('rest in x', r, x)])

  // scanner findings. BEFORE has no scan folder, so only its redactJsonLine runs here.
  const scans: Record<string, Mod> = {}
  for (const ver of ['NEW', 'V050', 'V040']) scans[ver] = await import(ROOTS[ver] + '/scan/jsonl.ts')
  const passes = new Set(['secrets', 'cards'])
  const scan = (ver: string, text: string): string => {
    const m = mods[ver]!, s = scans[ver]
    const parts: string[] = []
    try {
      const lines = text.split('\n').map((l) => { const o = m.redactJsonLine(l); return `${o.text === l ? 'same' : 'changed'}/${total(o.hits)}` })
      parts.push(`line ${lines.join(' ')}`)
    } catch { parts.push('line THROW') }
    if (!s) return [...parts, 'no scanner'].join('; ')
    try {
      const p = s.planJsonl(text, [], passes, 'n0nce')
      const c = s.jsonlHits(text, [], passes)
      parts.push(`plan ${JSON.stringify(p.hits)}${p.plan === null ? ' NULL' : ` stretches ${p.plan.stretches.length}`}; count ${JSON.stringify(c.hits)}`)
    } catch (e: any) { parts.push('scan THROW ' + e.constructor.name) }
    return parts.join('; ')
  }
  const scanLine = (id: string, text: string): void => console.log(`${id} | ${Object.keys(ROOTS).map((ver) => `${ver}: ${scan(ver, text)}`).join(' | ')}`)
  const inner = (second: string): string => JSON.stringify([`["Cookie: session=",${second}]`])
  for (const second of ['true', '[]', 'null', '{}']) scanLine(`S1 ${second}`, inner(second))
  const keyLine = `["${KEYN}=${v}"]`
  scanLine('S1 true + key line', inner('true') + '\n' + keyLine)
  scanLine('S2 cookie,7', '["Cookie: session=",7]')
  scanLine('S2 name,number,y', `["${PW}=",${num},"y"]`)
  scanLine('S2 inner card string', JSON.stringify([JSON.stringify(['Cookie: session=', card])]))
  scanLine('S2 inner card number', JSON.stringify([`["Cookie: session=",${card}]`]))
  for (const middle of ['7', 'true']) {
    scanLine(`S2 inner three items, ${middle}, card string`, JSON.stringify([`["Cookie: session=",${middle},"${card}"]`]))
    scanLine(`S2 inner three items, ${middle}, card number`, JSON.stringify([`["Cookie: session=",${middle},${card}]`]))
  }
  scanLine('S2 cookie,7 + key line','["Cookie: session=",7]\n' + keyLine)
  scanLine('S2 name,number + key line', `["${PW}=",${num},"y"]\n` + keyLine)
}

async function t1(ver: string): Promise<void> {
  const m = await load(ver)
  const s = r.slice(0, 4)
  for (const n of [400000, 650000]) {
    const t0 = process.cpuUsage().user
    let res: string
    try { res = m.redactDeep({ log: `${KEYN}=${a}`, x: (a + s).repeat(n), [PW]: a + s }).value.x.includes(s) ? 'rest shows' : 'hidden' }
    catch (e: any) { res = 'THROW ' + e.constructor.name }
    console.log(`T1 ${ver} n=${n} | ${res} | cpu ${Math.round((process.cpuUsage().user - t0) / 1000)} ms`)
  }
}

async function speed(ver: string): Promise<void> {
  const m = await load(ver)
  const cpu = (f: () => void): number => { const t = process.cpuUsage(); f(); const d = process.cpuUsage(t); return Math.round((d.user + d.system) / 1000) }
  const shapes: Array<[string, string, number[], (size: number) => string]> = [
    ['u2028-one-quote', 'redact', [16000, 64000], (size) => { const h = `${PW}="x\u2028`; return h.repeat(Math.ceil(size / h.length)) }],
    ['u2028-one-quote-short-head', 'redact', [16000, 64000], (size) => "a='z\u2028".repeat(Math.ceil(size / 5))],
    ['u2028-three-quotes', 'redact', [16000, 64000], (size) => { const h = `a='z\u2028b="z\u2028c=\`z\u2028`; return h.repeat(Math.ceil(size / h.length)) }],
    ['numbers-list', 'redactText', [128000, 512000], (size) => { const h: string[] = []; for (let i = 0; i * 8 < size; i++) h.push(String(1000000 + i)); return `["${PW}=",${h.join(',')}]` }],
    ['numbers-name-before-each', 'redactText', [80000, 320000], (size) => `[${Array.from({ length: size / 20 }, (_, i) => `"${PW}=",${1000000 + i}`).join(',')},"y"]`],
  ]
  const started = Date.now()
  for (const [label, fn, sizes, make] of shapes) {
    const got: string[] = []
    for (const size of sizes) {
      if (Date.now() - started > 30000) { got.push(`${size}: not_checked (time)`); continue }
      const input = make(size)
      got.push(`${size}: ${cpu(() => m[fn](input))} ms`)
    }
    console.log(`SPEED ${ver} ${label} ${fn} | ${got.join(' | ')}`)
  }
}

async function onNode(ver: string): Promise<void> {
  const { redact, redactDeep } = await import(`./nodebuild/${ver}.mjs`)
  const s = r.slice(0, 4)
  for (const n of [120000, 130000, 400000]) {
    let res: string
    try { res = redactDeep({ log: `${KEYN}=${a}`, x: (a + s).repeat(n), [PW]: a + s }).value.x.includes(s) ? 'rest shows' : 'hidden' }
    catch (e: any) { res = 'THROW ' + e.constructor.name }
    console.log(`T1 ${ver} node n=${n} | ${res}`)
  }
  for (const size of [5500000, 5625000, 16000000]) {
    let res: string
    try { res = redact(`${KEYN}=${v}\n` + 'a'.repeat(size)).text.includes(v) ? 'secret shows' : 'secret hidden' }
    catch (e: any) { res = 'THROW ' + e.constructor.name }
    console.log(`LONG-WORD ${ver} node redact, ${size} letters beside a secret | ${res}`)
  }
}

const [mode, ver] = process.argv.slice(2)
if (mode === 't1') await t1(ver!)
else if (mode === 'speed') await speed(ver!)
else if (mode === 'node') await onNode(ver!)
else await light()
