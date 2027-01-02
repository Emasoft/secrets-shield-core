import { NEW, OLD, V040, NOB, rng, tools, shows, tmpl, eq, HERE } from './lib'
const seed = Number(process.argv[2]), end = Date.now() + 52000
const r = rng(seed), { pick, int, secret } = tools(r)
const E = '\x1b', M = '[JANITOR-REDACTED:assignment]'
let used: string[] = []
const S = () => { if (used.length && r() < 0.2) return pick(used); const s = secret(); used.push(s); return s }
const NAME = ['password', 'token', 'api_key', 'DB_PASSWORD', 'secret', 'user', 'x', 'session', 'cookie', 'storage_key', 'data-token', 'xs.token', 'NEXT_TOKEN']
const ANG = ['<', '>', '->', '=>', '<<', '>>', '&lt;', '&gt;', '</', '/>', '<b>', '</b>', '>&2 ', '2>', '<!--', '-->', '<<<', '< ', ' >', '>=', '<=']
const Q = ['"', "'", '`', '\\"', "\\'", '']
const piece: Array<() => string> = [
  () => pick(ANG), () => pick(ANG), () => pick(ANG) + pick(NAME) + pick(['=', ':', ': ', ' = ', '=>', '==', ':=']) , () => { const q = pick(Q); return pick(ANG) + pick(NAME) + pick(['=', ':', ': ']) + q + S() + (r() < 0.8 ? q : '') },
  () => { const q = pick(Q); return pick(NAME) + pick(['=', ': ']) + q + S() + q }, () => S(), () => pick(Q), () => pick(Q) + pick([',', '+x+', ' + x + ', ';', ' ']) + pick(Q), () => ' ', () => pick(['a', 'b1', 'x=1', ',', ';', '|', '(', ')', '{', '}', '[', ']', '+', '&', '#', '%22', '\\n', '\\t', '\n', '\t']),
  () => `https:\/\/u:${S()}@h.example/p`, () => `--passw\x6frd ${S()}`, () => `--t\x6fken="${S()}"`, () => `sshpass -p ${S()}`, () => `curl -u me:${S()}`, () => `Cookie: a=${S()}; t\x6fken=${S()}`, () => `Authorization: Bear\x65r ${S()}`, () => `Bear\x65r "${S()}"`, () => pick([E + '[0m', E + '[31m', E + '[K', '\\u001b[1m', '^[[0m', E + '(B']), () => M,
  () => `<passw\x6frd>${S()}</passw\x6frd>`, () => `<input name="passw\x6frd" value="${S()}">`, () => `<a data-t\x6fken="${S()}" href="x">`, () => `Map<t\x6fken:string,`, () => `-e DB_PASSW\x4fRD=${S()}`, () => 'Server=h;Passw\x6frd=' + S() + ';', () => `f("passw\x6frd", "${S()}")`, () => `|| "${S()}"`, () => `"t\x6fken": "${S()}"`,
]
const text = () => { let t = ''; const n = 1 + int(7); for (let i = 0; i < n; i++) t += pick(piece)(); return t }
const wrap: Array<(t: string) => string> = [t => t, t => t, t => JSON.stringify({ a: t, n: 1 }), t => JSON.stringify([t, text()]), t => JSON.stringify({ a: JSON.stringify({ b: t }) }), t => 'log ' + JSON.stringify({ a: t }), t => t + '\n' + JSON.stringify({ m: text() })]
const entries: Array<[string, (L: any, t: string) => { text: string; hits: any }]> = [['redact', (L, t) => L.redact(t)], ['redactText', (L, t) => L.redactText(t)], ['redactJsonLine', (L, t) => L.redactJsonLine(t)], ['redactAnsi', (L, t) => { const x = L.redactAnsi(t); return typeof x === 'string' ? { text: x, hits: {} } : x }]]
const parses = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
const found: Record<string, any[]> = {}, count: Record<string, number> = {}
const add = (k: string, x: any) => { count[k] = (count[k] ?? 0) + 1; const l = (found[k] ??= []); l.push(x); l.sort((a, b) => a.in.length - b.in.length); l.length = Math.min(l.length, 10) }
let n = 0, diff = 0
while (Date.now() < end) {
  used = []; n++
  const t = pick(wrap)(text())
  for (const [e, f] of entries) {
    if (e === 'redactJsonLine' && !parses(t)) continue
    let a: any, o: any
    try { a = f(NEW, t) } catch (x) { let old = 'ok'; try { f(OLD, t) } catch { old = 'throws' } if (old === 'ok') { let nb = 'ok'; try { f(NOB, t) } catch { nb = 'throws' } add(`${e} throws, noB ${nb}`, { in: tmpl(t, used) }) } continue }
    let nb: any; try { nb = f(NOB, t) } catch { continue }
    if (a.text !== nb.text) diff++
    else continue
    try { o = f(OLD, t) } catch { continue }
    const T = (x: string) => tmpl(x, used)
    for (const [i, s] of used.entries()) { const [x, y, b] = [shows(a.text, s), shows(o.text, s), shows(nb.text, s)]
      if (x > y && x > b) { let v = '?'; try { v = String(shows(f(V040, t).text, s)) } catch {} add(`${e} leak new${x} old${y} v040:${v}`, { i, in: T(t), new: T(a.text), old: T(o.text) }) } }
    const lines = t.split('\n'), al = a.text.split('\n'), ol = o.text.split('\n')
    if (al.length === lines.length && ol.length === lines.length) lines.forEach((l, i) => { if (/^\s*[{[]/.test(l) && parses(l) && !parses(al[i]) && parses(ol[i])) add(`${e} breaks JSON`, { in: T(t), new: T(a.text) }) })
    const a2 = f(NEW, a.text), o2 = f(OLD, o.text)
    if (a2.text !== a.text && o2.text === o.text) add(`${e} second run`, { in: T(t), one: T(a.text), two: T(a2.text), noB: (() => { const q = f(NOB, nb.text); return q.text === nb.text })() })
  }
}
await Bun.write(`${HERE}/fuzzB-${seed}.json`, JSON.stringify({ seed, n, diff, count, found }, null, 1))
console.log(seed, n, 'changed by B', diff, count)
