// Re-runs the findings of the fourth group of old reviews. Values are made up at run time and never printed: only verdicts.
// Each run is started with a 48 s alarm: perl -e 'alarm 48; exec @ARGV' bun recheck-4.ts [mode] [VERSION] [...]
//   (no mode)            all light cases, all four versions
//   speed <VER>          CPU time at two sizes (d997684b F2, 4ce3c25e Q4, 06ba3574 Major1)
//   long <VER> <fn> <n>  a block of n lines (d997684b F3)
//   probe                controls for the verdicts of the first run
//   entry                the forms the entry quoted-value-with-a-space names
//   backtick             the pinned form of the entry inline-code-shape
import { existsSync, readFileSync } from 'node:fs'

import { ROOTS } from './versions.ts'
// BEFORE has no scan folder: the scanner of next is paired with the core of BEFORE in a copy of my own.
const LIB: Record<string, string> = ROOTS
const VERS = Object.keys(ROOTS)

let seed = 0x4eed17
const rnd = (n: number): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n }
const pick = (set: string, n: number): string => Array.from({ length: n }, () => set[rnd(set.length)]!).join('')
const UP = 'QWZXVKHJ', LOW = 'qwzxvkhj', DIG = '2345679'
const mixed = (n: number): string => { let s = ''; for (let i = 0; i < n; i++) { const set = [UP, LOW, DIG][i % 3]!; s += set[rnd(set.length)] } return s }

const PW = 'pass' + 'word', TK = 'to' + 'ken', KEYN = 'API_' + 'KEY', SEC = 'sec' + 'ret'
const mark = (kind: string): string => '[JANITOR-' + 'REDACTED:' + kind + ']'
const ESC = '\u001b', BEL = '\u0007'
const v = 'v' + mixed(9), w = 'W' + mixed(9), C = 'c' + mixed(8), B = 'b' + mixed(19), V18 = 'n' + mixed(17)
const a64 = mixed(64)
const P = 's' + 'k-' + 'maple-orbit-quartz-lantern'
const gh = 'gh' + 'p_' + pick(UP + LOW + DIG, 36)
const card = '4' + '111' + '1'.repeat(12)
const num = '4821' + '3377'
const pem = (kind: string) => '-----BEGIN ' + kind + ' PRIVATE KEY-----'
const pemEnd = (kind: string) => '-----END ' + kind + ' PRIVATE KEY-----'
const J = JSON.stringify

type Mod = Record<string, any>
type Res = { out: any; hits: number }
async function load(ver: string): Promise<Mod> {
  const root = ROOTS[ver]!
  const p = await import(root + '/core/patterns.ts')
  const an = await import(root + '/core/ansi.ts')
  const pl = await import(root + '/core/pipeline.ts')
  const sc = await import(LIB[ver] + '/scan/redact.ts')
  // The scanner must be paired with the pipeline of the same tree.
  const scp = await import(LIB[ver] + '/core/pipeline.ts')
  return { ...p, redactAnsi: an.redactAnsi, redactAll: pl.redactAll, planRedaction: sc.planRedaction, ALL: scp.ALL_PASSES }
}

const total = (h: Record<string, number>): number => Object.values(h).reduce((x, y) => x + y, 0)
const parses = (s: string): boolean => { try { JSON.parse(s); return true } catch { return false } }
const S = (o: any): string => (typeof o === 'string' ? o : J(o))
const count = (s: string, part: string): number => s.split(part).length - 1
const MARK = '[JANITOR-' + 'REDACTED'

function call(m: Mod, fn: string, input: any): Res {
  if (fn === 'redactDeep') { const o = m.redactDeep(input); return { out: o.value, hits: total(o.hits) } }
  if (fn === 'redactBlocks') { const o = m.redactBlocks([{ type: 'text', text: input }]); return { out: o.content[0].text, hits: total(o.hits) } }
  if (fn === 'redactAll') { const o = m.redactAll(input, []); return { out: o.text, hits: total(o.hits) } }
  if (fn === 'redactJsonLine(str)') { const o = m.redactJsonLine(J(input)); return { out: parses(o.text) ? JSON.parse(o.text) : o.text, hits: total(o.hits) } }
  const o = m[fn](input)
  return { out: o.text, hits: total(o.hits) }
}

const mods: Record<string, Mod> = {}
/** One line per case and function: the verdict of each version. */
function row(id: string, fn: string, judge: (m: Mod) => string): void {
  const cells = VERS.map((ver) => {
    try { return ver + '=' + judge(mods[ver]!) } catch (e) { return ver + '=THROWS ' + (e as Error).name }
  })
  console.log([id, fn, ...cells].join(' | '))
}
/** Runs fns on input; secrets are [label, text] pairs that must not show. */
function hide(id: string, fns: string[], input: any, secrets: [string, string][], extra?: (r: Res, input: any) => string): void {
  for (const fn of fns) row(id, fn, (m) => {
    const r = call(m, fn, input)
    const s = S(r.out)
    const said: string[] = []
    const shown = secrets.filter(([, t]) => s.includes(t)).map(([l]) => l)
    said.push(shown.length ? 'shows ' + shown.join(',') : 'hidden')
    if (typeof input === 'string' && fn !== 'redactJsonLine(str)' && parses(input) && !parses(s)) said.push('BROKEN')
    if (extra) said.push(extra(r, input))
    return said.filter(Boolean).join(' ')
  })
}
/** For harmless text: whether anything changes. */
function same(id: string, fns: string[], input: string): void {
  for (const fn of fns) row(id, fn, (m) => {
    const r = call(m, fn, input)
    return S(r.out) === input ? 'kept' : 'CHANGED hits=' + r.hits + (parses(input) && !parses(S(r.out)) ? ' BROKEN' : '')
  })
}
function plan(id: string, input: string, secrets: [string, string][]): void {
  row(id, 'planRedaction', (m) => {
    const { plan: p, hits } = m.planRedaction(input, [], m.ALL)
    if (p === null) return 'PLAN-NULL hits=' + total(hits)
    const restored = p.parts.map((x: any) => (x.t === 'new' ? p.stretches[x.stretch].value : x.text)).join('')
    const kept = p.parts.map((x: any) => (x.t === 'new' ? '\u0000' : x.text)).join('')
    const shown = secrets.filter(([, t]) => kept.includes(t)).map(([l]) => l)
    const vals: string[] = p.stretches.map((x: any) => x.value)
    const signs = vals.filter((x) => x.includes('",')).length
    const own = secrets.filter(([, t]) => vals.includes(t)).map(([l]) => l)
    return (shown.length ? 'shows ' + shown.join(',') : 'hidden') + ' restore=' + (restored === input ? 'ok' : 'BAD') + ' stretches=' + vals.length + ' with-signs=' + signs + ' own-value=' + (own.join(',') || 'none')
  })
}

function controls(): void {
  // Planted difference: a bare word with no name must show, a known token must not.
  hide('CONTROL-shows', ['redact'], 'note ' + v + ' end', [['v', v]])
  hide('CONTROL-hidden', ['redact'], 'note ' + gh + ' end', [['gh', gh]])
  row('CONTROL-plan', 'planRedaction', (m) => (m.planRedaction('a ' + gh + ' b', [], m.ALL).plan?.stretches.length === 1 ? 'one stretch' : 'UNEXPECTED'))
}

function d997684b(): void {
  const K = KEYN + '=' + v
  plan('d997-F1a', '{"body":"[' + card + ']","b":"' + K + '"}', [['card', card], ['v', v]])
  plan('d997-F1b', '{"' + PW + '":"[' + card + ']"}', [['card', card]])
  plan('d997-F1c', J({ body: '{"card":' + card + '}', [PW]: v }), [['card', card], ['v', v]])

  const obj = (x: string) => ({ log: PW + '=' + v, x, [PW]: x })
  hide('d997-F4 v+w', ['redactDeep'], obj(v + w), [['w', w], ['v', v]])
  hide('d997-F4 w+v', ['redactDeep'], { log: PW + '=' + v, x: w + v, [PW]: w + v }, [['w', w], ['v', v]])
  for (const [label, sep, esc] of [['tab', '\t', '\\t'], ['newline', '\n', '\\n']] as const) {
    const head = mixed(4), tail = mixed(4)
    hide('d997-F4low ' + label, ['redactDeep'], { [PW]: head + sep + tail, x: 'see ' + head + esc + tail + ' here' }, [['tail', tail], ['head', head]])
  }

  const body = pick(UP + LOW, 40)
  const key = pem('RSA') + '\nProc-Type: 4,ENCRYPTED\n\n' + body + '\n' + pemEnd('RSA')
  plan('d997-F5', '[' + J(key) + ',' + card + ']', [['body', body], ['card', card]])

  for (const [label, first] of [['obj', '{"ok":1}'], ['log', '[INFO] start'], ['ok', 'ok']] as const) {
    const text = first + '\n  {\n   "' + PW + '": ' + num + '\n  }'
    hide('d997-F6 ' + label, ['redact', 'redactText', 'redactAll'], text, [['num', num]], (r) => 'block=' + (parses(S(r.out).split('\n').slice(1).join('\n')) ? 'parses' : 'BROKEN'))
  }

  const f7 = '{"k":"' + pem('A') + '","b":1,"d":2}'
  row('d997-F7', 'redact', (m) => {
    const r = call(m, 'redact', f7)
    return parses(r.out) ? 'parses members=' + Object.keys(JSON.parse(r.out)).length + '/3' : 'does-not-parse'
  })

  for (const [label, val] of [['bools', '[true,false]'], ['empties', '[[],{}]'], ['null', '[null]'], ['object', '{"a":true,"b":false,"c":null}']] as const) {
    const text = J({ [PW]: val })
    for (const fn of ['redactJsonLine', 'redact', 'redactText']) row('d997-F8 ' + label, fn, (m) => {
      const r = call(m, fn, text)
      const parsed = parses(r.out) ? JSON.parse(r.out)[PW] : undefined
      const shape = r.out === text ? 'unchanged' : parsed === mark('assignment') ? 'one-marker' : typeof parsed === 'string' && parsed.includes(MARK) ? 'opened-inside' : 'other'
      return shape + ' hits=' + r.hits + (parses(r.out) ? '' : ' BROKEN')
    })
  }

  const f9 = '{"a":"curl -u,' + pem('A') + '"}'
  row('d997-F9', 'redact', (m) => { const r = call(m, 'redact', f9); return (parses(r.out) ? 'parses' : 'BROKEN') + ' hits=' + r.hits + ' markers-started=' + count(r.out, MARK) })
  row('d997-F9', 'planRedaction', (m) => (m.planRedaction(f9, [], m.ALL).plan === null ? 'PLAN-NULL' : 'plan'))

  const f10 = J({ [PW]: J([pem('A')]), b: 1 })
  row('d997-F10', 'redact twice', (m) => {
    const one = call(m, 'redact', f10), two = call(m, 'redact', one.out)
    return (two.out === one.out ? 'stable' : 'CHANGES') + ' hits1=' + one.hits + ' hits2=' + two.hits + (parses(one.out) ? '' : ' first-BROKEN') + (parses(two.out) ? '' : ' second-BROKEN')
  })

  const f11 = 'x ["' + PW + '=",' + num + ',"y"] tail'
  hide('d997-F11', ['redact', 'redactText'], f11, [['num', num]], (r) => {
    const s = S(r.out)
    return 'bracket=' + (parses(s.slice(s.indexOf('['), s.lastIndexOf(']') + 1)) ? 'parses' : 'BROKEN')
  })
}

function v7569(): void {
  const dots = '...' + P + '.md'
  const p3: [string, string][] = [['P', P]]
  hide('7569-B1 env', ['redactJsonLine', 'redact', 'redactText'], J({ env: KEYN + '=' + P, out: 'see ' + dots }), p3)
  hide('7569-B1 api_key', ['redactJsonLine', 'redact', 'redactText'], J({ ['api_' + 'key']: P, out: 'see ' + dots }), p3)
  hide('7569-B1 in-doc', ['redactJsonLine'], J({ d: J({ env: KEYN + '=' + P, out: 'see ' + dots }) }), p3)
  hide('7569-B1 deep', ['redactDeep'], [KEYN + '=' + P, dots], p3)

  const old = mark('slack-' + TK)
  const cookie = 'Cookie: session=' + V18
  const b2 = ESC + '[m' + cookie + ESC + '[m' + old
  const b2w = '\\u001b[m' + cookie + '\\u001b[m' + old
  const vs: [string, string][] = [['V', V18]]
  hide('7569-B2 text', ['redact', 'redactText', 'redactDeep', 'redactJsonLine(str)', 'redactAnsi'], b2, vs)
  hide('7569-B2 doc-in-string', ['redact', 'redactText'], J({ d: J({ c: b2 }) }), vs)
  hide('7569-B2 written-code-line', ['redact', 'redactText'], J({ c: b2w }), vs)
  hide('7569-B2 no-code', ['redact'], cookie + old, vs)

  const inner = (secretPart: string) => '{"pw":"' + secretPart + '"}'
  const cmd = "sshpass -p'" + ESC + '[0m\\"}Cookie:session=' + V18
  for (const [label, text] of [['with-old', old + ' run ' + inner(cmd)], ['without-old', 'run ' + inner(cmd)]] as const) {
    const lines: [string, string][] = [['line', J({ n: text })], ['doc', J({ d: J({ cmd: 'run ' + inner(cmd) }) })]]
    for (const [where, line] of lines) {
      if (where === 'doc' && label === 'with-old') continue
      hide('7569-F1 ' + label + ' ' + where, ['redactJsonLine'], line, vs, (r) => 'hits=' + r.hits + ' marker-behind-object=' + (count(S(r.out), '}' + MARK) > 0 ? 'yes' : 'no'))
    }
  }

  const f2 = PW + '=' + V18 + ESC + '[0m' + old
  for (const [label, line] of [['raw', f2], ['encoded', J(f2)]] as const) {
    hide('7569-F2 ' + label, ['redactJsonLine'], line, vs, (r) => 'hits=' + r.hits + ' old-marker=' + (S(r.out).includes('slack-') ? 'kept' : 'lost'))
  }

  const f3 = ESC + ']8;;h' + BEL + "sshpass -p'x" + ESC + ']8;;http://h/a' + ESC + '\\' + ESC + '[0mCookie:session=' + V18
  const plain = "sshpass -p'xCookie:session=" + V18
  for (const [label, line] of [['raw', f3], ['encoded', J(f3)], ['plain', plain]] as const) {
    hide('7569-F3 ' + label, ['redactText', 'redact'], line, vs, (r) => 'hits=' + r.hits + ' markers=' + count(S(r.out), MARK))
  }

  const q = 'q=%22' + P + '%22'
  const funcs = ['redact', 'redactText', 'redactJsonLine(str)']
  const both = (r: Res) => 'copies-shown=' + count(S(r.out), P)
  hide('7569-F4 url-newline', funcs, q + '\n' + dots, p3, both)
  hide('7569-F4 url-written-newline', funcs, q + ' \\n' + P + ' ' + dots, p3, both)
  hide('7569-F4 longer -x9', funcs, KEYN + '=' + P + '-x9\n' + dots, p3, both)
  hide('7569-F4 longer -', funcs, KEYN + '=' + P + '-\n' + dots, p3, both)
  hide('7569-F4 api-key-option', funcs, '--api-' + 'key ...' + P + '.txt', p3)
  hide('7569-F4 bearer', funcs, 'Bea' + 'rer ...' + P + '.txt', p3)
  hide('7569-F4 key-colon', funcs, 'key: ...' + P + '.txt', p3)

  const f6 = 'run ["docker login -p \'' + V18 + '\\\\","keep"] end'
  for (const [label, text] of [['backslashes', f6]] as const) {
    hide('7569-F6 ' + label, ['redactText', 'redact', 'redactJsonLine(str)'], text, vs, (r) => {
      const s = S(r.out)
      return 'array=' + (parses(s.slice(s.indexOf(' [') + 1, s.lastIndexOf('] end') + 1)) ? 'parses' : 'BROKEN') + (s.includes('keep') ? '' : ' LOST-keep')
    })
  }
}

function v4ce3(): void {
  const fns = ['redact', 'redactText', 'redactDeep', 'redactJsonLine(str)', 'redactAnsi']
  const c: [string, string][] = [['C', C]]
  const N = 'MYSQL_ROOT_' + PW.toUpperCase()
  const DB = 'DB_' + PW.toUpperCase(), DB2 = 'DB2_' + PW.toUpperCase()
  const q1: [string, string, [string, string][]][] = [
    ['a dq', 'echo "' + PW + ': " ' + N + '="' + C + '"', c],
    ['b sq', "echo '" + PW + ": ' " + N + "='" + C + "'", c],
    ['c option', 'echo "Using ' + TK + ': " --client-' + SEC + '="' + C + '"', c],
    ['d run', 'echo "' + TK + ': " ' + DB2 + '="' + C + '" ./run', c],
    ['e yaml', 'echo "' + TK + ': " client_' + SEC + '_key: "' + C + '"', c],
    ['f unclosed', 'x ' + TK + '=" ' + DB + '="' + C + '"', c],
    ['g two', 'x ' + TK + "=' " + B + PW + "='" + C + "'", [['C', C], ['B', B]]],
    ['h no-blank', 'echo "' + TK + ':" ' + N + '="' + C + '"', c],
  ]
  for (const [label, text, secrets] of q1) hide('4ce3-Q1 ' + label, fns, text, secrets)

  const paging = Buffer.from('{"offset":200,"limit":50}').toString('base64')
  const harmless: [string, string][] = [
    ['path-option', 'run --private-key " /home/u/.ssh/id_ed25519"'],
    ['path-midline', 'x ' + SEC + '="config/prod/secret2.yaml "'],
    ['backtick-file', 'x ' + TK + '=` ' + TK + '2-file.json `'],
    ['operator', 'x ' + TK + '=" =>something2"'],
    ['paging-json', '{"next' + 'Token": " ' + paging + '"}'],
    ['paging-eq', 'next' + 'Token=" ' + paging + '"'],
    ['js-concat', 'console.log("' + TK + ': " +user.sessionId2+ " end")'],
    ['js-concat2', 'log("' + PW + ': " +config.passwordHash+ " x")'],
    ['token-concat', '"To' + 'ken: " +accessTokenValue+ " "'],
    ['py-percent', 'print("' + PW + ': " %user_' + PW + '_1% " ")'],
    ['sql', '"... WHERE ' + PW + "=' \"+hashedPassword+\" '\""],
    ['php', PW + "=' \".$passwordHash.\" '"],
    ['i18n', PW + ': "Passwortbestätigung "'],
    ['i18n-key', PW + ': " login.form.' + PW + '-label"'],
    ['css', TK + ': " hljs-keyword-secondary"'],
    ['css-const', 'const ' + TK + ' = " ' + TK + '-punctuation"'],
    ['css-input', PW + ': " input-' + PW + '-field "'],
    ['test-title', 'test("' + PW + '", " rejects-an-empty-' + PW + '")'],
    ['t-call', 't("' + PW + '", "Passwortbestätigung ")'],
    ['rule-line', PW + ': " ---------------- "'],
    ['date', PW + ': " 2026-12-25"'],
    ['version', PW + ': " v1.22.333"'],
    ['url', PW + ': " https://example.com/docs"'],
    ['env-ref', 'x ' + PW + '=" %' + DB + '_1%"'],
  ]
  for (const [label, text] of harmless) same('4ce3-Q2 ' + label, ['redact'], text)
  for (const [label, val] of [['mail', 'admin2@example.com'], ['slug', 'my-app-db-credentials'], ['identifier', PW + '_confirmation_label'], ['hostport', 'localhost:54321']] as const) {
    row('4ce3-Q2 copy ' + label, 'redact', (m) => {
      const r = call(m, 'redact', PW + ': " ' + val + '"\nwrite to ' + val + ' now')
      const [first, second] = S(r.out).split('\n')
      return 'first=' + (first!.includes(val) ? 'kept' : 'hidden') + ' second=' + (second === 'write to ' + val + ' now' ? 'kept' : 'HIDDEN')
    })
  }
  hide('4ce3-Q2 gap lead-blank', ['redact'], 'db_' + PW + "=' " + v + "'\nmysql " + v + '\nx=' + v, [['v', v]], (r) => 'copies-shown=' + count(S(r.out), v))
  hide('4ce3-Q2 gap trail-blank', ['redact'], 'db_' + PW + "='" + v + " '\nmysql " + v + '\nx=' + v, [['v', v]], (r) => 'copies-shown=' + count(S(r.out), v))

  const ansiLine = '{"msg":"all is well","cmd":"' + TK + ": '" + C + "\\u001b[0m '\",\"n\":1}"
  hide('4ce3-Q3 ansi-json-line', ['redactAnsi', 'redactJsonLine'], ansiLine, c, (r) => (parses(S(r.out)) ? 'parses' : 'NOT-JSON') + (S(r.out).startsWith('***') ? ' all-masked' : ''))
  for (const [label, text] of [['glued', 'Pass' + 'word=" ' + mixed(14) + '"' + mixed(6)], ['code', TK + ': `' + C + ' ' + ESC + '[0m`']] as const) {
    row('4ce3-Q3 second-pass ' + label, 'redact twice', (m) => {
      const one = call(m, 'redact', text), two = call(m, 'redact', one.out)
      return (two.out === one.out ? 'stable' : 'CHANGES') + ' hits1=' + one.hits + ' hits2=' + two.hits
    })
  }

  // Q5: the forms the documentation rows were about.
  const s7 = '83' + '15279'
  const r5: [string, string, string][] = [
    ['7digits', PW + "=' " + s7 + "'", s7],
    ['storage-blank', 'STORAGE_KEY=" ' + a64 + '"', a64],
    ['storage-plain', 'STORAGE_KEY="' + a64 + '"', a64],
    ['session-blank', 'session=" ' + a64 + '"', a64],
    ['session-plain', 'session="' + a64 + '"', a64],
    ['mark+blank-inside', PW + "='" + gh + ' ' + v + "'", v],
    ['blank-inside', PW + "='" + mixed(3) + ' ' + v + "'", v],
    ['sshpass-trail', "sshpass -p '" + v + " '", v],
    ['sshpass-lead', "sshpass -p ' " + v + "'", v],
    ['mysql-lead', "mysql -p' " + v + "'", v],
    ['holds-comma', PW + '=" ' + v + ',x' + '"', v],
    ['dotted', PW + '=" cfg.' + v + '.key"', v],
    ['brackets', PW + '=" ' + v + '(x)"', v],
    ['shape-lead', PW + '=" ' + v + '"', v],
    ['shape-trail', PW + '="' + v + ' "', v],
  ]
  for (const [label, text, secretPart] of r5) hide('4ce3-Q5 ' + label, ['redact'], text, [['value', secretPart]])
}

function v06ba(): void {
  const parts = ['gl' + 'rtr-', 'gl' + 'rt-', 'gl' + 'dt-', 'gl' + 'pat-', 'gl' + 'ptt-', 'gl' + 'ft-']
  for (const target of [387, 406, 460]) {
    const chosen: string[] = []
    for (let i = 0; chosen.join('|').length < target; i++) chosen.push(parts[i % parts.length]!)
    const alt = chosen.join('|')
    row('06ba-Minor2 len=' + alt.length, 'redact', (m) => {
      const text = 'rule("gitlab_' + TK + '", "' + alt + '")'
      return call(m, 'redact', text).out === text ? 'kept' : 'CHANGED'
    })
  }
  for (const ver of VERS) console.log('06ba-Minor3 | ' + ver + ' zz-probe.test.ts exists=' + existsSync(ROOTS[ver] + '/core/tests/zz-probe.test.ts'))
  for (const ver of ['NEW', 'BEFORE', 'V050']) {
    const src = readFileSync(ROOTS[ver] + '/core/patterns.ts', 'utf8').split('\n')
    const at = src.findIndex((l) => /function isBareBeginning/.test(l))
    const near = src.slice(Math.max(0, at - 4), at + 4).join('\n')
    console.log('06ba-Minor2 | ' + ver + ' code line of isBareBeginning=' + (at + 1) + ' limit-400-within-4-lines=' + /\b400\b/.test(near))
  }
}

/** Controls for the verdicts of the first run: the same form without the one thing the finding is about. */
function probe(): void {
  // Speed control: the expression the reviews blamed must look slow to this clock.
  for (const n of [16000, 32000]) console.log('CONTROL-slow | naive expression, ' + n + ' blanks | ' + cpu(() => { ('a' + ' '.repeat(n) + 'b').replace(/,?\s*$/, '') }))

  same('4ce3-Q2 path-midline no-blank', ['redact'], 'x ' + SEC + '="config/prod/secret2.yaml"')
  same('4ce3-Q2 backtick-file no-blank', ['redact'], 'x ' + TK + '=`' + TK + '2-file.json`')

  for (const [label, head] of [['blank-behind-sign', "db_" + PW + "=' " + v + "'"], ['no-blank', "db_" + PW + "='" + v + "'"]] as const) {
    row('4ce3-Q2 gap ' + label, 'redact', (m) => {
      const out: string[] = call(m, 'redact', head + '\nmysql ' + v + '\nx=' + v).out.split('\n')
      return 'lines-showing=' + (out.map((l, i) => (l.includes(v) ? i + 1 : 0)).filter(Boolean).join(',') || 'none')
    })
  }

  const s7 = '83' + '15279'
  for (const [label, text, part] of [
    ['7digits', PW + "='" + s7 + "'", s7],
    ['holds-comma', PW + '="' + v + ',x"', v],
    ['dotted', PW + '="cfg.' + v + '.key"', v],
    ['brackets', PW + '="' + v + '(x)"', v],
  ] as const) hide('4ce3-Q5 no-blank ' + label, ['redact'], text, [['value', part]])
  for (const [label, text, part] of [
    ['password-name', PW + '=" ' + a64 + '"', a64],
    ['pass-name', 'db_pa' + 'ss=" ' + v + '"', v],
    ['secret-name', 'client_' + SEC + '=" ' + v + '"', v],
    ['token-name', TK + '=" ' + v + '"', v],
    ['storage-json', J({ STORAGE_KEY: ' ' + a64 }), a64],
  ] as const) hide('4ce3-Q5 name ' + label, ['redact'], text, [['value', part]])

  row('d997-F11 marker', 'redact', (m) => {
    const out: string = call(m, 'redact', 'x ["' + PW + '=",' + num + ',"y"] tail').out
    return out.includes('",' + MARK) ? 'bare' : out.includes('","' + MARK) ? 'quoted' : 'other'
  })

  for (const [label, val, copy] of [['tab', 'Qx7z' + '\t' + 'Wk9v', 'Qx7z\\tWk9v'], ['newline', 'Qx7z' + '\n' + 'Wk9v', 'Qx7z\\nWk9v'], ['tab-long', 'Qx7zJh4' + '\t' + 'Wk9vZq2', 'Qx7zJh4\\tWk9vZq2']] as const) {
    row('d997-F4low ' + label + ' len=' + val.length, 'redactDeep', (m) => {
      const out = call(m, 'redactDeep', { [PW]: val, written: 'see ' + copy + ' here', raw: 'see ' + val + ' here' }).out
      return 'member=' + (out[PW].includes('Wk9v') ? 'shows' : 'hidden') + ' written-copy=' + (out.written.includes('Wk9v') ? 'shows' : 'hidden') + ' raw-copy=' + (out.raw.includes('Wk9v') ? 'shows' : 'hidden')
    })
  }

  const f10 = J({ [PW]: J([pem('A')]), b: 1 })
  const kinds = (s: string): string => [...s.matchAll(/REDACTED:([a-z0-9-]+)/g)].map((x) => x[1]).join('+') || 'none'
  row('d997-F10 kinds', 'redact twice', (m) => {
    const one = call(m, 'redact', f10), two = call(m, 'redact', one.out)
    return 'first=' + kinds(one.out) + ' second=' + kinds(two.out) + ' key-shown=' + two.out.includes('BEGIN A')
  })

  const f6 = 'run ["docker login -p \'' + V18 + ESC + ']8;;http://h/a' + ESC + '\\","keep"] end'
  hide('7569-F6 link-end-2', ['redactText', 'redact', 'redactJsonLine(str)'], f6, [['V', V18]], (r) => (S(r.out).endsWith('","keep"] end') ? 'array-tail=kept' : 'array-tail=LOST'))
}

/** The places where the entry quoted-value-with-a-space says a value with a blank at one end stays visible. */
function entry(): void {
  const forms = (s: string): [string, string][] => [
    ['option', '--pass' + 'word "' + s + '"'],
    ['call', 'setEnv("' + KEYN + '", "' + s + '")'],
    ['operator', PW + ' = env.PW || "' + s + '"'],
    ['sshpass', "sshpass -p '" + s + "'"],
  ]
  for (const [end, val] of [['lead', ' ' + v], ['trail', v + ' '], ['none', v]] as const) {
    for (const [label, text] of forms(val)) hide('entry ' + label + ' ' + end, ['redact'], text, [['value', v]])
  }
}

/** The form the test of the entry inline-code-shape pins, and what differs from the input of the review. */
function backtick(): void {
  const see = (name: string) => 'see ' + TK + ': `' + name + '` here'
  const eq = (name: string) => 'x ' + TK + '=`' + name + '`'
  for (const [label, text] of [
    ['pinned colon', see('check.py')],
    ['colon digit-name', see(TK + '2-file.json')],
    ['colon no-digit-name', see(TK + '-file.json')],
    ['equals pinned-name', eq('check.py')],
    ['equals digit-name', eq(TK + '2-file.json')],
    ['equals no-digit-name', eq(TK + '-file.json')],
  ] as const) same('backtick ' + label, ['redact'], text)
}

// --- heavy modes, one version per process ---
const cpu = (f: () => void): string => { const t = process.cpuUsage(); f(); const d = process.cpuUsage(t); return Math.round((d.user + d.system) / 1000) + 'ms' }

async function speed(ver: string): Promise<void> {
  const m = await load(ver)
  const K = KEYN + '=' + v
  const b = (n: number) => ' '.repeat(n)
  const shapes: [string, string, number, (n: number) => string][] = [
    ['d997-F2 json-line', 'redact', 10000, (n) => 'x\n{"a":"' + K + '",' + b(n) + '"b":1}\ny'],
    ['d997-F2 json-line', 'redactText', 10000, (n) => 'x\n{"a":"' + K + '",' + b(n) + '"b":1}\ny'],
    ['d997-F2 card', 'redactAll', 20000, (n) => 'x\n{"a":' + card + ',' + b(n) + '"b":1}\ny'],
    ['d997-F2 brace', 'redact', 20000, (n) => '{ ' + K + ' ' + b(n) + 'x'],
    ['4ce3-Q4 two', 'redact', 16000, (n) => 'x ' + PW + "='" + b(n) + C + "' y='" + b(n) + "'"],
    ['4ce3-Q4 two', 'redactText', 16000, (n) => 'x ' + PW + "='" + b(n) + C + "' y='" + b(n) + "'"],
    ['4ce3-Q4 one', 'redact', 16000, (n) => 'x ' + PW + "='" + b(n) + C + "' y"],
    ['4ce3-Q4 value+run', 'redact', 16000, (n) => 'x ' + PW + "='" + C + "' y='" + b(n) + "'"],
    ['4ce3-Q4 value+run', 'redactText', 16000, (n) => 'x ' + PW + "='" + C + "' y='" + b(n) + "'"],
    ['06ba-Major1 a=', 'redactText', 8000, (n) => '{"a=' + b(n) + 'x":"y"}'],
    ['06ba-Major1 a=', 'redactJsonLine', 8000, (n) => '{"a=' + b(n) + 'x":"y"}'],
    ['06ba-Major1 name=', 'redactText', 8000, (n) => '{"' + PW + '=' + b(n) + 'x":"y"}'],
  ]
  for (const [id, fn, n, make] of shapes) {
    const cells = [n, n * 2].map((size) => {
      const text = make(size)
      try { let hits = 0; const t = cpu(() => { hits = call(m, fn, text).hits }); return size + '=' + t + ' hits=' + hits } catch (e) { return size + '=THROWS ' + (e as Error).name }
    })
    console.log([id, fn, ver, ...cells].join(' | '))
  }
}

async function long(ver: string, fn: string, n: number): Promise<void> {
  const m = await load(ver)
  const text = 'x\n[\n"' + KEYN + '=' + v + '",\n' + '1,\n'.repeat(n) + '1\n]'
  let said = ''
  const t = cpu(() => {
    try { const r = call(m, fn, text); said = S(r.out).includes(v) ? 'shows v' : 'hidden' } catch (e) { said = 'THROWS ' + (e as Error).name }
  })
  console.log(['d997-F3', fn, ver, 'lines=' + n, said, t].join(' | '))
}

const [mode, ver, fn, n] = process.argv.slice(2)
if (mode === 'speed') await speed(ver!)
else if (mode === 'long') await long(ver!, fn!, Number(n))
else if (mode === 'probe') { for (const one of VERS) mods[one] = await load(one); probe() }
else if (mode === 'entry') { for (const one of VERS) mods[one] = await load(one); entry() }
else if (mode === 'backtick') { for (const one of VERS) mods[one] = await load(one); backtick() }
else {
  for (const one of VERS) mods[one] = await load(one)
  controls()
  d997684b()
  v7569()
  v4ce3()
  v06ba()
}
