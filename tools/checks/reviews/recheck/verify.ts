// Runs each open finding of #110 again on the four frozen trees. Values are made up at run time and never printed.
//   bun verify.ts light [filter]     leak, over-hiding and breakage cases, one block each
//   bun verify.ts speed <f1|f2|new1|rd|dtime>
//   bun verify.ts scan               planner cases (BEFORE: its core copied under verify-before/ beside the scan of NEW)
//   bun verify.ts node               the long-run case on Node, after: bun build <root>/core/patterns.ts --target=node --outfile verify-node/<VER>.mjs
import { spawnSync } from 'node:child_process'
import { Buffer } from 'node:buffer'

import { ROOTS } from './versions.ts'
const VERS = Object.keys(ROOTS)
const SELF = import.meta.filename

// ---- made-up values
let seed = 0x110fe
const rnd = (n: number): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n }
const pick = (set: string, n: number): string => Array.from({ length: n }, () => set[rnd(set.length)]!).join('')
const UP = 'QWZXVKHJ', LOW = 'qwzxvkhj', DIG = '2345679'
const B64 = UP + LOW + DIG + 'mnprstABCD'
const mixed = (n: number): string => { let s = ''; for (let i = 0; i < n; i++) { const set = [UP, LOW, DIG][i % 3]!; s += set[rnd(set.length)] } return s }
const strong = (): string => 'm' + mixed(13)
const b64 = (s: string): string => Buffer.from(s, 'utf8').toString('base64')
const PW = 'pass' + 'word', TK = 'to' + 'ken', KEYN = 'API_' + 'KEY', AU = 'au' + 'th'
const MARK = '[JANITOR-' + 'REDACTED:assignment]'
const ESC = '\x1b', BS = '\\'
const BEGIN = '-----BEGIN ' + 'PRIVATE' + ' KEY-----', END = '-----END ' + 'PRIVATE' + ' KEY-----'
const pem = (n: number): string => [BEGIN, ...Array.from({ length: n }, () => pick(B64, 64)), END, ''].join('\n')
const wrap = (s: string, w: number): string[] => s.match(new RegExp(`.{1,${w}}`, 'g'))!

type Mod = Record<string, any>
async function load(ver: string): Promise<Mod> {
  if (ver === 'SHOWALL' || ver === 'HIDEALL') {
    const f = (x: string) => ({ text: ver === 'SHOWALL' ? x : '', hits: {} })
    return { redact: f, redactText: f, redactJsonLine: f, redactAnsi: f, redactDeep: (x: any) => ({ value: ver === 'SHOWALL' ? x : '', hits: {} }) }
  }
  const p = await import(ROOTS[ver] + '/core/patterns.ts')
  const an = await import(ROOTS[ver] + '/core/ansi.ts')
  return { ...p, redactAnsi: an.redactAnsi }
}
const SHORT: Record<string, string> = { redact: 'r', redactText: 'rT', redactJsonLine: 'rJL', redactDeep: 'rD', redactAnsi: 'rA' }
const STR = ['redact', 'redactText', 'redactJsonLine', 'redactDeep']
const ALL = [...STR, 'redactAnsi']
const parses = (s: string): boolean => { try { JSON.parse(s); return true } catch { return false } }
/** any 6-character piece of value (the whole when shorter) visible in out */
const seen = (out: string, value: string): boolean => {
  const w = Math.min(6, value.length)
  for (let i = 0; i + w <= value.length; i++) if (out.includes(value.slice(i, i + w))) return true
  return false
}
const count = (out: string, s: string): number => out.split(s).length - 1

type Case = { id: string; input: any; fns: string[]; secrets?: Record<string, string>; judge?: (out: string, input: string) => string }
const cases: Case[] = []
const add = (id: string, input: any, secrets: Record<string, string>, fns = STR): void => { cases.push({ id, input, fns, secrets }) }
const change = (id: string, input: string, fns = STR): void => { cases.push({ id, input, fns, judge: (o, i) => (o === i ? 'same' : `CHANGED(${count(o, '[JANITOR')}mk)`) }) }
const judged = (id: string, input: string, fns: string[], judge: (o: string, i: string) => string): void => { cases.push({ id, input, fns, judge }) }

// ---- the two root-cause leaks
{
  // WHY 'us:' + 9: base64 without padding. With '=' before mysql the older code reads mysql too. w must have 10 characters or more, so that its copy is hidden.
  const w = strong(), v = strong(), B = b64('us' + ':' + mixed(9))
  const t = (mid: string) => `s://u:${w}@${mid}mysql ${w}curl -u:${v}`
  add('leak-1', JSON.stringify({ a: t(B), [AU]: B }), { v, w }, ALL)
  add('leak-1 ctl-no-auth-member', JSON.stringify({ a: t(B) }), { v, w })
  add('leak-1 ctl-mark-typed-in', JSON.stringify({ a: t(MARK) }), { v, w })
  const padded = b64('us' + ':' + mixed(11))
  add('leak-1 ctl-padded-auth', JSON.stringify({ a: t(padded), [AU]: padded }), { v, w })
  const short = strong().slice(0, 9)
  add('leak-1 ctl-w-of-9', JSON.stringify({ a: `s://u:${short}@${B}mysql ${short}curl -u:${v}`, [AU]: B }), { v, short })
}
{
  const v = strong(), w = strong()
  const t = (code: string) => `${v}mysql -p${w}"passwd":"${v}"h:9:a:b:${v}${code}`
  add('leak-2', JSON.stringify({ a: t(ESC + '[31m') }), { w, v }, ALL)
  add('leak-2 ctl-no-code', JSON.stringify({ a: t('') }), { w, v }, ALL)
}

// ---- F3, F4: YAML
{
  const v = strong()
  add('F3 nested-data', `data: |\n  ${PW}: |\n    ${v}`, { v })
  add('F3 nested-script', `script: |\n  ${PW}: |\n    ${v}`, { v })
  add('F3 configmap', `data:\n  app.yaml: |\n    ${PW}: |\n      ${v}\n`, { v })
  add('F4 control', `${PW}: |\n  ${v}`, { v })
  add('F4a blank-line', `${PW}: |\n\n  ${v}`, { v })
  add('F4b comment-behind', `${PW}: |\n    ${v}\n  # note\nb: 1`, { v })
  add('F4c space-colon', `${PW} : |\n  ${v}`, { v })
  add('F4c tag', `${PW}: !!str |\n  ${v}`, { v })
  add('F4c anchor', `${PW}: &a |\n  ${v}`, { v })
  add('F4c slash-key', `app.io/${PW}: |\n  ${v}`, { v })
  add('F4d list-item', `${PW}s:\n  - |\n    ${v}`, { v })
  add('F4d diff', `+${PW}: |\n+  ${v}`, { v })
  add('F4d cat-n', `     1\t${PW}: |\n     2\t  ${v}`, { v })
}

// ---- F5: .pgpass
{
  const a = strong(), b = 'Z' + mixed(9), v = strong()
  const line = (p: string) => `h:5432:d:u:${p}`
  add('F5 control', line(v), { v })
  add('F5 dquote', line(a + '"' + b), { head: a, tail: b })
  add('F5 squote', line(a + "'" + b), { head: a, tail: b })
  add('F5 escaped-colon', line(a + BS + ':' + b), { head: a, tail: b })
  add('F5 trailing-space', line(v) + ' \n', { v })
  add('F5 bom', '\ufeff' + line(v), { v })
  add('F5 indented', '  ' + line(v), { v })
  add('F5 underscore-host', `db_primary:5432:d:u:${v}`, { v })
  add('F5 socket-dir', `/var/run/postgresql:5432:d:u:${v}`, { v })
  add('F5 ipv6', `::1:5432:d:u:${v}`, { v })
  add('F5 domain-user', `h:5432:d:DOM${BS}${BS}admin:${v}`, { v })
  add('F5 echo-unquoted', `echo ${line(v)} >> ~/.pgpass`, { v })
}

// ---- F6: npm and yarn
{
  const p = mixed(14), B = b64('us:' + p), raw = mixed(9)
  const u1 = b64(raw + 'é' + mixed(4)), u2 = b64(raw + '\t' + mixed(4))
  add('F6 control', `_${AU}=${B}`, { B })
  add('F6 NPM_CONFIG', `NPM_CONFIG__${AU.toUpperCase()}=${B}`, { B })
  add('F6 export-lower', `export npm_config__${AU}=${B}`, { B })
  add('F6 flag', `npm publish --_${AU}=${B}`, { B })
  add('F6 config-set-quoted-key', `npm config set "//r.example/:_${AU}" "${B}"`, { B })
  add('F6 yarn-quoted', `npmAuthIdent: "us:${p}"`, { p })
  add('F6 yarn-bare', `npmAuthIdent: us:${p}`, { p })
  add('F6 yarn-base64', `npmAuthIdent: "${B}"`, { B })
  add('F6 _password-nonascii', `_${PW}=${u1}`, { u1 })
  add('F6 _password-tab', `_${PW}=${u2}`, { u2 })
  // control: the same registry form with a plain ASCII value
  {
    const plain = b64(mixed(15))
    add('F6 registry ctl-plain-ascii', `//r.example/:_${PW}=${plain}`, { plain })
  }
  for (const [n, u] of [['nonascii', u1], ['tab', u2]] as const) {
    add(`F6 registry _password-${n}`, `//r.example/:_${PW}=${u}`, { u })
    add(`F6 config-set _password-${n}`, `npm config set //r.example/:_${PW} ${u}`, { u })
  }
}

// ---- F7: Docker logins
{
  const p = mixed(14)
  const j = (x: string) => `{"${AU}":"${x}"}`
  const d = (id: string, x: string) => add(id, j(x), { x })
  d('F7 control', b64('us:' + p))
  d('F7 final-newline', b64('us:' + p + '\n'))
  d('F7 non-ascii', b64('us:é' + p))
  d('F7 empty-user', b64(':' + p))
  d('F7 spaced-user', b64('a b:' + p))
  const slashy = b64('us:???' + p + '???')
  add('F7 escaped-slash', j(slashy.replaceAll('/', BS + '/')), { x: slashy.split('/').sort((a, b) => b.length - a.length)[0]! })
  const cfg = b64(JSON.stringify({ auths: { 'r.example': { [AU]: b64('us:' + p) } } }))
  add('F7 dockerconfigjson-yaml', `  .dockerconfigjson: ${cfg}`, { cfg })
  add('F7 dockerconfigjson-json', JSON.stringify({ data: { '.dockerconfigjson': cfg } }), { cfg })
}

// ---- wrapped private keys (F8, under-60, behind =, short last line, F9c head, F10)
const linesJudge = (parts: string[]) => (o: string): string => `${parts.filter(l => o.includes(l.slice(0, Math.min(l.length, 20)))).length}/${parts.length}vis`
{
  const key = b64(pem(6))
  const at = (id: string, make: (l: string[]) => string, w: number, k = key) => {
    const l = wrap(k, w)
    judged(id, make(l), STR, linesJudge(l))
  }
  const yaml = (l: string[]) => 'client-key-data: >-\n' + l.map(x => '    ' + x).join('\n')
  at('F8 control-64', yaml, 64)
  at('F8 w48', yaml, 48)
  at('F8 written-nl', l => JSON.stringify({ d: yaml(l) }), 64)
  at('F8 backslash-ends', l => 'KEY_DATA: ' + l.join(BS + '\n'), 64)
  at('F8 diff', l => '+client-key-data: >-\n' + l.map(x => '+    ' + x).join('\n'), 64)
  at('F8 cat-n', l => '     1\tclient-key-data: >-\n' + l.map((x, i) => `     ${i + 2}\t    ${x}`).join('\n'), 64)
  at('F8 blank-before-BEGIN', yaml, 64, b64('\n' + pem(6)))
  at('F8 bag-attributes', yaml, 64, b64('Bag Attributes\n    friendlyName: k\n' + pem(6)))
  for (const w of [40, 48, 56, 59, 60]) at(`under60 w${w}`, l => 'tls.key: |\n' + l.map(x => '    ' + x).join('\n'), w)
  const one = b64(pem(3))
  add('behind-eq CLIENT_KEY', `CLIENT_KEY=${one}`, { one })
  add('behind-eq TLS_DATA', `TLS_DATA=${one}`, { one })
  add('behind-eq from-literal', `kubectl create secret generic s --from-literal=tls.crt=${one}`, { one })
  add('behind-eq ctl-quoted', `CLIENT_KEY="${one}"`, { one })
  add('behind-eq ctl-colon', `CLIENT_KEY: ${one}`, { one })
  add('behind-eq ctl-PRIVATE_KEY', `PRIVATE_KEY=${one}`, { one })
  add('behind-eq ctl-pw', `${PW}=${one}`, { one })
  const head = b64(pem(1)).slice(0, 64)
  for (const tail of [pick(B64, 3) + '=', pick(B64, 2) + '==']) {
    const label = tail.endsWith('==') ? '2pad' : '1pad'
    judged(`short-last-line ${label}`, `tls.key: |\n    ${head}\n    ${tail}`, STR, o => `head=${seen(o, head) ? 'SHOW' : 'hide'},last=${o.includes(tail) ? 'SHOW' : 'hide'}`)
  }
}
{
  // F10 overlap: the block line is `x=<first 64>`, the rest of the key stands at column 0
  const l = wrap(b64(pem(6)), 64)
  judged('F10 overlap', `${PW}: |\n  x=${l[0]}\n${l.slice(1).join('\n')}`, STR, linesJudge(l))
  for (const word of ['done', 'EOF1', 'else', 'kind']) {
    const k = [b64(pem(1)).slice(0, 64), pick(B64, 64)]
    judged(`F10 trailing-${word}`, `cat <<E\n${k.join('\n')}\n${word}\n`, ['redact', 'redactText'], (o) => `word=${o.includes('\n' + word + '\n') ? 'stays' : 'GONE'}`)
  }
}

// ---- F9a: one word under a secret name in a block
{
  const SEC = 'sec' + 'ret'
  const words: Array<[string, string]> = [
    [SEC + 's', 'id=npmrc,src=.npmrc'], [SEC + 's', 'npmrc=./x/.npmrc'], [SEC + 's', 'github_' + TK + '=GITHUB_' + TK.toUpperCase()], [SEC + 's', 'secret/data/ci/npm'],
    [PW, '/run/secrets/db_pw'], [TK, '~/.aws/credentials'], [PW, '/var/lib/data'], [PW, 'Required.'], [TK, 'Bearer'], [KEYN.toLowerCase(), 'X-Api-Key'], [TK, 'GIT_AUTH_' + TK.toUpperCase()],
    [SEC, 'my-app-db-credentials'], [PW, '[A-Z_]+'], [PW, 'minLength=8,maxLength=64'], [TK, 'exit_code==0'], [PW, 'ENC[AES256_GCM,data:abc,type:str]'],
  ]
  words.forEach(([n, x], i) => change(`F9a-${i}`, `${n}: |\n  ${x}`))
  const x = 'id=npmrc,src=.npmrc'
  judged('F9a spread', `${'sec' + 'rets'}: |\n  ${x}\nrun: docker build --${'sec' + 'ret'} ${x} .`, STR, o => `copies-left=${count(o, x)}/2`)
}
// ---- F9b: five colon fields
{
  ;['db:5432:LOG:statement:checkpoint', 'config.py:6432:class:Meta:abstract=True', 'main.go:12:undefined:Foo:DidYouMeanBar2', '"urn:1:isbn:book:Vol2EditionABcd"', 'GET "user:1001:profile:cache:V2hashAbCdEf"']
    .forEach((t, i) => change(`F9b-${i}`, t))
  judged('F9b spread', 'config.py:6432:class:Meta:abstract=True\nmodels.py:    abstract=True', STR, o => `copies-left=${count(o, 'abstract=True')}/2`)
}
// ---- F9c: other over-hiding
for (const [n, t] of [['url', 'http://h.example/x'], ['basic-none', 'basic:none'], ['scope', 'scope:read write']] as const) change(`F9c ${n}`, `{"${AU}": "${b64(t)}"}`)
for (const len of [29, 36]) change(`F9c grep-head-${len}`, `grep -q '^${b64(BEGIN).slice(0, len)}' f`)

// ---- .pgpass indented or in prose
{
  const v = strong()
  add('pgpass indented', `  db.example.com:5432:appdb:appuser:${v}`, { v })
  add('pgpass in-prose', `the line is db.example.com:5432:appdb:appuser:${v} in the file`, { v })
  add('pgpass control', `db.example.com:5432:appdb:appuser:${v}`, { v })
}

// ---- older reviews
{
  const v1 = 'm' + mixed(9), v2 = 'Z' + mixed(9), v = strong()
  judged('faf6-L4a', { [PW]: v1 + v2, x: `${v1}${ESC}[31m${v2} end` }, ['redactDeep'], o => { const m = JSON.parse(o); return `member=${seen(m[PW], v1) ? 'SHOW' : 'hide'},x-v1=${seen(m.x, v1) ? 'SHOW' : 'hide'},x-v2=${seen(m.x, v2) ? 'SHOW' : 'hide'}` })
  judged('faf6-L4b', { log: `${KEYN}=${v1}`, cred: ['https://u', ':', v1, '\t', v2, '@h.io'].join(''), x: `${v1}${BS}t${v2}` }, ['redactDeep'], o => { const m = JSON.parse(o); return `log-v1=${seen(m.log, v1) ? 'SHOW' : 'hide'},cred-v2=${seen(m.cred, v2) ? 'SHOW' : 'hide'},x-v1=${seen(m.x, v1) ? 'SHOW' : 'hide'},x-v2=${seen(m.x, v2) ? 'SHOW' : 'hide'}` })
  add('c96-F2 written', `${PW}=${v1}${BS}u001b]8;;h${BS}u001b${BS}u001b${BS}${BS}${v2} end`, { v1, v2 }, ALL)
  add('c96-F2 real-bytes', `${PW}=${v1}${ESC}]8;;h${ESC}${ESC}${BS}${v2} end`, { v1, v2 }, ALL)
  add('c96-F2 ctl-good-link', `${PW}=${v1}${BS}u001b]8;;h${BS}u001b${BS}${BS}${v2} end`, { v1, v2 }, ALL)
}
{
  const v = strong()
  const doc = `{"a":"x${BS}t${PW}=${v}"}`
  add('R1-1.1t member-log', { d: doc, log: v }, { v }, ['redactDeep'])
  add('R1-1.1t line', JSON.stringify({ d: doc, log: v }), { v }, ['redactJsonLine', 'redactText'])
  add('R1-1.4e call', `f(" ${PW}:",${TK}="${v}")`, { v })
  add('R1-1.4e no-call', `x " ${PW}:",${TK}="${v}"`, { v })
  add('R1-1.4e ctl-no-blank', `f("${PW}:",${TK}="${v}")`, { v })
  add('R1-1.4e ctl-no-label', `f(x,${TK}="${v}")`, { v })
  add('R1-1.4e ctl-less-than', `f("<${PW}:",${TK}="${v}")`, { v })
  const w = strong()
  add('R1-1.5', `<${PW}>${w}</${PW}>\n{"m":"<${PW}=${w}curl -u me:${v}"}`, { v }, ALL)
  add('R1-1.5 ctl-second-line-only', `{"m":"<${PW}=${w}curl -u me:${v}"}`, { v }, ALL)
  add('R1-1.5 plain-form', `${PW}=${w}\n${PW}=${w}curl -u me:${v}`, { v }, ALL)
}
{
  const h = pick('0123456789abcdef', 32)
  const k = `_gitlab_session x = '`
  add('R1-2.1 rD', { [k]: h }, { h }, ['redactDeep'])
  add('R1-2.1 rJL', JSON.stringify({ [k]: h }), { h }, ['redactJsonLine'])
  add('R1-2.2a rD', { name: '_gitlab_session', value: h }, { h }, ['redactDeep'])
  add('R1-2.2a rJL', JSON.stringify({ name: '_gitlab_session', value: h }), { h }, ['redactJsonLine'])
  const m = strong()
  add('X1 list', `["curl x${BS}n'${KEYN}=${m}'${BS}n' -b session=${h}'"]`, { h, m })
  add('X1 object', `{"a":"curl x${BS}n'${KEYN}=${m}'${BS}n' -b session=${h}'"}`, { h, m })
}
{
  const body = mixed(21)
  const g = 'gl' + 'dt-', d = 'dop' + '_v1_'
  for (const [n, t] of [
    ['plus', `f("${TK}", "${g}" + "${body}")`], ['glued', `f("${TK}", "${g}""${body}")`], ['comma', `f("${TK}", "${g}", "${body}")`], ['line-end', `f("${TK}", "${d}\n${body}")`],
  ] as const) add(`R3-noteA ${n}`, t, { body })
}
{
  const x = strong(), y = 'Z' + mixed(9), z = strong()
  const netrc = JSON.stringify({ b: `machine h login u ${PW} ${x}&"${y}` })
  add('3370-F5.rJ', netrc, { head: x, second: y }, ['redactJsonLine', 'redactText', 'redactDeep'])
  add('3370-F5.rJ plain-netrc', `machine h login u ${PW} ${x}&"${y}`, { head: x, second: y })
  add('3370-F5.rJ ctl-amp-only', `machine h login u ${PW} ${x}&${y}`, { head: x, second: y })
  add('3370-F5.rJ ctl-quote-only', `machine h login u ${PW} ${x}"${y}`, { head: x, second: y })
  const semi = (o: string) => `semicolons=${count(o, ';')}/2,value=${seen(o, z) ? 'SHOW' : 'hide'}`
  judged('3370-F7d', `docker login ${PW}:${z}; \nmachine h login u ${PW} ${z}; x`, ['redact', 'redactText'], semi)
  judged('B-F7c', `docker login ${PW}:${z}; \nmachine h login u ${PW} ${z};`, ['redact', 'redactText'], semi)
  judged('3370-F7d without-netrc', `docker login ${PW}:${z}; x`, ['redact', 'redactText'], o => `semicolons=${count(o, ';')}/1`)
}
{
  const n = '4' + pick('0123456789', 10), card = '4' + '111' + '1'.repeat(12)
  add('4345-3b blank', `["${PW}=", ${n}, "x"]`, { n }, ['redact', 'redactText', 'redactJsonLine'])
  add('4345-3b no-blank', `["${PW}=",${n},"x"]`, { n }, ['redact', 'redactText', 'redactJsonLine'])
  add('4345-3b blank-16', `["${PW}=", ${card}, "x"]`, { n: card }, ['redact', 'redactText', 'redactJsonLine'])
}
{
  const v = strong(), b = 'Z' + mixed(13)
  judged('B-H5a', `${v} curl -u=${MARK}:${b}?api${'key'}=${v}`, ['redact', 'redactText'], o => `v-left=${count(o, v)}/2,b=${seen(o, b) ? 'SHOW' : 'hide'}`)
}

// ---- running the light cases
function result(m: Mod, c: Case): string {
  const by = new Map<string, string[]>()
  for (const fn of c.fns) {
    let res: string
    try {
      const o = fn === 'redactDeep' ? m.redactDeep(c.input).value : m[fn](c.input).text
      const out = typeof o === 'string' ? o : JSON.stringify(o)
      const inText = typeof c.input === 'string' ? c.input : JSON.stringify(c.input)
      res = c.judge ? c.judge(out, inText) : Object.entries(c.secrets!).map(([label, value]) => `${label}:${seen(out, value) ? 'SHOW' : 'hide'}`).join(' ')
      if (typeof c.input === 'string' && parses(c.input) && !parses(out) && !c.judge) res += ' +BROKEN'
    } catch (e: any) { res = 'THROW ' + e.constructor.name }
    by.set(res, [...(by.get(res) ?? []), SHORT[fn]!])
  }
  return [...by].map(([res, list]) => `${res}(${by.size === 1 ? 'all' : list.join(',')})`).join(' ; ')
}

async function light(filter: string): Promise<void> {
  const mods: Record<string, Mod> = {}
  for (const v of [...VERS, 'SHOWALL', 'HIDEALL']) mods[v] = await load(v)
  let planted = 0, fired = 0
  for (const c of cases) {
    // PLANT: a leak check must say SHOW on a version that hides nothing; a change check must differ between hiding nothing and hiding all.
    planted++
    const leakCheck = c.secrets !== undefined
    const showAll = result(mods.SHOWALL!, c), hideAll = result(mods.HIDEALL!, c)
    if (leakCheck ? !/hide/.test(showAll.replace(/\([^)]*\)/g, '')) && !/SHOW/.test(hideAll) : showAll !== hideAll) fired++
    else console.log(`PLANT-FAILED ${c.id}: ${showAll} / ${hideAll}`)
    if (filter && !c.id.startsWith(filter)) continue
    const rows = VERS.map(v => [v, result(mods[v]!, c)] as const)
    const groups = new Map<string, string[]>()
    for (const [v, r] of rows) groups.set(r, [...(groups.get(r) ?? []), v])
    console.log(`${c.id} | ${[...groups].map(([r, vs]) => `${vs.length === VERS.length ? 'ALL4' : vs.join('+')}: ${r}`).join(' || ')}`)
  }
  console.log(`PLANT fired on ${fired}/${planted} cases`)
}

// ---- times
const cpu = (f: () => void): number => { const a = process.cpuUsage(); f(); const b = process.cpuUsage(a); return Math.round((b.user + b.system) / 1000) }

function timedInput(m: Mod, kind: string, n: number): () => void {
  if (kind === 'f1') { const t = AU + BS.repeat(n); return () => m.redact(t) }
  if (kind === 'f1-noword') { const t = 'abcd' + BS.repeat(n); return () => m.redact(t) }
  if (kind === 'f2') {
    const head = b64('-----BEGIN ' + 'PRIVATE KEY').slice(0, 29)
    const lines: string[] = []
    for (let size = 0; size < n; size += 65) lines.push(head + pick(B64, 64 - head.length))
    const t = lines.join('\n')
    return () => m.redact(t)
  }
  if (kind === 'new1-rd') { const o = { [AU]: BS.repeat(n) }; return () => m.redactDeep(o) }
  if (kind === 'new1-r') { const t = AU + ' ' + BS.repeat(n); return () => m.redact(t) }
  if (kind === 'new1-noword') { const t = 'abcd ' + BS.repeat(n); return () => m.redact(t) }
  if (kind === 'rd') { const v = strong(); const o = Array.from({ length: n }, () => ({ [PW]: v })); return () => m.redactDeep(o) }
  const per = Math.floor(n / 500)
  let s = ''
  for (let i = 0; i < 500; i++) { const v = 'm' + mixed(19); const h = `${TK}=${v.slice(0, 10)}${ESC}[0m${v.slice(10)}\n`; s += h + 'word '.repeat(Math.max(1, Math.floor((per - h.length) / 5))) + '\n' }
  const t = JSON.stringify({ note: s })
  return () => m.redactText(t)
}

const PLAN: Record<string, Array<[string, number]>> = {
  f1: [['f1', 25600], ['f1', 51200], ['f1', 102400], ['f1-noword', 102400]],
  f2: [['f2', 51200], ['f2', 102400], ['f2', 204800], ['f2', 409600]],
  new1: [['new1-rd', 12300], ['new1-rd', 24600], ['new1-rd', 49200], ['new1-r', 8000], ['new1-r', 16000], ['new1-noword', 16000]],
  rd: [['rd', 1600], ['rd', 3200]],
  dtime: [['dtime', 125000], ['dtime', 250000], ['dtime', 500000]],
}

function speed(group: string): void {
  const started = Date.now()
  for (const [kind, n] of PLAN[group]!) {
    const cells = VERS.map(v => {
      if (Date.now() - started > 40000) return `${v} not-run`
      const r = spawnSync(process.execPath, [SELF, 'child', v, kind, String(n)], { timeout: Math.max(1000, 47000 - (Date.now() - started)), killSignal: 'SIGKILL', encoding: 'utf8' })
      return `${v} ${r.status === 0 ? r.stdout.trim() : r.signal ? 'killed-at-time-limit' : 'failed'}`
    })
    console.log(`${kind} n=${n} | ${cells.join(' | ')}`)
  }
}

// ---- planner
async function scan(): Promise<void> {
  const roots: Record<string, string> = { NEW: ROOTS.NEW!, BEFORE: ROOTS.BEFORE!, V050: ROOTS.V050!, V040: ROOTS.V040! }
  const passes = new Set(['secrets', 'cards'])
  const total = (h: Record<string, number>) => Object.values(h).reduce((x, y) => x + y, 0)
  const v = strong(), n = 7391000 + rnd(900), card = '4' + '111' + '1'.repeat(12)
  const keyLine = `["${KEYN}=${v}"]`
  const texts: Array<[string, string]> = [
    ['control key line', keyLine],
    ['S2b name,number,y + key line', `["${PW}=",${n},"y"]\n${keyLine}`],
    ['S2b cookie,7 + key line', `["Cookie: session=",7]\n${keyLine}`],
    ['S2a inner card number', JSON.stringify([`["Cookie: session=",true,${card}]`])],
  ]
  for (const [ver, root] of Object.entries(roots)) {
    const p = await import(root + '/core/patterns.ts')
    const s = await import(root + '/scan/jsonl.ts')
    for (const [name, text] of texts) {
      // each step on its own: an older redactJsonLine can throw where its planner still answers
      let line: string, planned: string
      try { line = text.split('\n').map(l => { const o = p.redactJsonLine(l); return `${o.text === l ? 'same' : 'changed'}/${total(o.hits)}` }).join(' ') } catch { line = 'THROW' }
      try {
        const plan = s.planJsonl(text, [], passes, 'n0nce')
        planned = `plan ${plan.plan === null ? 'NULL' : 'stretches=' + plan.plan.stretches.length} planHits=${total(plan.hits)} countHits=${total(s.jsonlHits(text, [], passes).hits)}`
      } catch { planned = 'plan THROW' }
      console.log(`${name} | ${ver} | redactJsonLine ${line} | ${planned}`)
    }
  }
}

// ---- the long run on Node
async function nodeChild(ver: string, n: number): Promise<void> {
  const m = await import(`${process.env.BUILT}/${ver}.mjs`)
  const v = strong()
  const text = `${KEYN}=${v}\n` + 'a'.repeat(n)
  try { console.log(m.redact(text).text.includes(v) ? 'SHOW' : 'hide') } catch (e: any) { console.log('THROW ' + e.constructor.name + (String(e.stack).includes('hideGluedKeys') ? ' in hideGluedKeys' : '')) }
}
function node(): void {
  const started = Date.now()
  for (const n of [5500000, 5625000, 16000000]) {
    const cells = VERS.map(v => {
      if (Date.now() - started > 38000) return `${v} not-run`
      const r = spawnSync('node', [SELF, 'nodechild', v, String(n)], { timeout: Math.max(1000, 46000 - (Date.now() - started)), killSignal: 'SIGKILL', encoding: 'utf8' })
      return `${v} ${r.status === 0 ? r.stdout.trim() : r.signal ? 'killed-at-time-limit' : 'failed'}`
    })
    console.log(`letters=${n} | ${cells.join(' | ')}`)
  }
}

const [mode, a1, a2, a3] = process.argv.slice(2)
if (mode === 'light') await light(a1 ?? '')
else if (mode === 'speed') speed(a1!)
else if (mode === 'child') { const m = await load(a1!); m.redact('x'); const f = timedInput(m, a2!, Number(a3)); console.log(`${cpu(f)}ms`) }
else if (mode === 'scan') await scan()
else if (mode === 'node') node()
else if (mode === 'nodechild') await nodeChild(a1!, Number(a2))
