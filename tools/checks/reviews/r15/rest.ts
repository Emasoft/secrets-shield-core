// matrix 1: a strong value beside a sign in a tool password, and a longer secret that holds it. matrix 2: codes around and in values of many shapes, copies plain. argv: part i/n, which
import { FN, VS, j, PW, pw, TK, tk, ak, docs, show, strip, type V } from './lib.ts'
const which = process.argv[2]!, until = Date.now() + 55000
const v = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), rest = j('Hn5bV3', 'kT8yF6'), E = '\x1b', B = '\\'
const out = new Map<string, { n: number; ex: string }>(); const part = Number(process.argv[3] ?? 0), of = Number(process.argv[4] ?? 1); let step = 0
let runs = 0, cut = false
const vis = (o: string | null, z: string) => o === null ? -1 : strip(o).split(z).length - 1
function test(f: string, text: string, zs: string[], tag: string) {
  runs++; const n0 = FN[f]!('NEW', text), r9 = FN[f]!('RC9', text); if (n0 === r9) return
  const o = { NEW: n0, RC9: r9, RC8: FN[f]!('RC8', text), V040: FN[f]!('V040', text) } as Record<V, string | null>, d = docs(text)
  for (const [i, z] of zs.entries()) { const [a, b, c] = [vis(o.NEW, z), vis(o.RC9, z), vis(o.V040, z)]; const k = a > b && a > c ? 'LEAK' : a > b ? 'REG9' : ''; if (k) { const key = `${k} z${i} ${tag} ${f}`; const e = out.get(key); if (e) e.n++; else out.set(key, { n: 1, ex: show(f, text, [v, rest, ...zs]) }) } }
  if (d && docs(o.NEW!) < d) for (const x of ['RC9', 'V040'] as V[]) if (o[x] !== null && docs(o[x]!) > docs(o.NEW!)) { const key = `JSON ${tag} ${f} vs ${x}`; const e = out.get(key); if (e) e.n++; else out.set(key, { n: 1, ex: show(f, text, [v, rest, ...zs]) }) }
}
const tools = ['sshpass -p ', 'curl -u me:', 'mysql -p', 'docker login -p ', 'openssl enc -k ']
if (which === 'rest') {
  const cmds = [`DB_${PW}=${B}'V${B}'`, `'${tk}="V"'`, `"DB_${PW}='V'"`, `"${tk}=V${B}"`, `'${tk}="V'`, `"${tk}='V${E}[0m'"`, `"${tk}=V${E}(B"`, `DB_${PW}=V${B}`]
  const two = [`${TK}="X"`, `${TK}='X'`, `${TK}=X`, `${tk}: X`, `x; ${TK}="X"`, `run ${TK}=X now`, `--${tk} X`, `--${tk}="X"`, `https://u:X@h.io/`, `https://h.io/?${tk}=X`, `sshpass -p X h`, `mysql -pX`, `mysql -p"X"`, `{"${tk}":"X"}`, `f("${ak}", "X")`, `a\\t${TK}=X`, `Cookie: s=X`, `Bearer X`, `a=b;Password=X;c=d`, `curl -u me:X`, `machine h login u ${pw} X`, `curl -b s=X h`]
  const xs = [v + rest, rest + v, rest + v + rest, v + '-' + rest, v + ',' + rest, v + ' ' + rest]
  for (const t of tools) for (const c of cmds) for (const s of two) for (const x of xs) { if (step++ % 17 % of !== part) continue; if (Date.now() > until) { cut = true; break }
    const a = t + c.replace('V', () => v) + ' h', b = s.replace('X', () => x)
    for (const f of ['redact', 'redactText']) { test(f, a + '\n' + b, [rest], 'lines'); test(f, b + '\n' + a, [rest], 'lines') }
    for (const f of ['redact', 'redactText', 'redactJsonLine']) { test(f, JSON.stringify({ a, b }), [rest], 'json'); test(f, JSON.stringify({ a, b: JSON.stringify({ q: b }) }), [rest], 'inner') } }
} else {
  const S = [v, j('Qm4Xv9Tz2L', 'p7Rc8Wd3'), j('GhTrWqPl', 'MzNbVkXs'), j('47182093', '60528841'), j('47182093', ',60528841'), j('marble-otter', '-canyon-hut'), j('k7w2Q', '9z4bX'), j('-0.77152', '03012345'), j('/Qm4Xv9Tz2', 'Lp7Rc8Wd3==')], N = ['strong', 'ident', 'letters', 'digits', 'list', 'slug', 'ten', 'float', 'slash']
  const C = [E + '[31m', E + '[K', E + '(B', E + '[?25h', E, E + ']8;;http://h/a' + E + B, '\\u001b[0m', '\\x1b[0m', '\\e[m', '\\\\u001b[0m', '^[[0m']
  const places: Array<(z: string, c: string) => string> = [(z, c) => c + z, (z, c) => z + c, (z, c) => c + z + c, (z, c) => z.slice(0, 6) + c + z.slice(6), (z, c) => c + '"' + z + '"' + c, (z, c) => '"' + z + c + '"', (z, c) => B + '"' + z + c + B + '"', (z, c) => z + '"' + c, (z, c) => z + c + B]
  const wrap = [(k: string, z: string) => `${k}${z}`, (k: string, z: string) => `"${k}${z}"`, (k: string, z: string) => `'${k}${z}'`, (k: string, z: string) => `${k}'${z}'`, (k: string, z: string) => `"${k}'${z}'"`]
  for (const [si, z] of S.entries()) for (const c of C) for (const [pi, p] of places.entries()) for (const w of wrap) for (const t of tools) for (const eq of ['=', ': ']) { if (step++ % 17 % of !== part) continue; if (Date.now() > until) { cut = true; break }
    const a = t + w(`DB_${PW}${eq}`, p(z, c)) + ' h', b = 'use ' + z + ' end', tag = N[si]! + ' p' + pi
    test('redact', a + '\n' + b, [z], tag + ' lines'); test('redact', b + '\n{"id":' + JSON.stringify(z) + '}\n' + a, [z], tag + ' lines2')
    test('redactText', JSON.stringify({ a, b, c: { id: z } }), [z], tag + ' json'); test('redactJsonLine', JSON.stringify({ b, a, c: [z, 1] }), [z], tag + ' json')
  }
}
console.log('runs', runs, 'complete', !cut); for (const [k, e] of [...out].sort()) console.log(`\n# ${k} x${e.n}\n${e.ex}`)
