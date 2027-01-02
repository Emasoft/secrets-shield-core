import { S, FN, VS, isDoc, show, leak } from '../r10/lib.ts'
const b = '\\', bad: Record<string, number> = {}; let n = 0
for (const e of ['u001b', 'u001B']) for (const s of ['GH', 'MIX']) for (const pre of ['', 'password=', 'token: ']) for (const end of ['n', 't', '"', '/', 'r', 'u0041', `n${b}n`, `"x${b}"`, `u001b${b}n`, `u001b${b}"`, `u001b${b}${b}n`, `u001b${b}u001b[0m`, `u001b${b}u001b${b}${b}`, `${b}`, `${b}${b}n`, `${b}${b}"`, `${b}${b}u001b[0m`]) for (const code of ['', 'cut']) {
  const L = `${b}${e}]8;;${b}${e}${b}${end}`, v = S[s]!, t = `{"a":"${pre}${code ? v.slice(0, 7) + L + v.slice(7) : v + L}"}`
  if (!isDoc(t)) { bad['not json ' + end] = 1; continue }
  for (const f of ['redact', 'redactText', 'redactJsonLine']) { n++; const o = Object.fromEntries(VS.map(x => [x, FN[f]!(x, t)])); const st = VS.map(x => (o[x]!.err ? 'T' : isDoc(o[x]!.s) ? 'ok' : 'BROKEN')).join('/'); if (st.includes('BROKEN') || st.includes('T')) { const k = `${f} end ${JSON.stringify(end)} ${st}`; bad[k] = (bad[k] ?? 0) + 1 } }
}
console.log(n, 'order', VS.join('/')); console.log(JSON.stringify(bad, null, 1))
