import { S, FN, VS, show, leak, isDoc } from '../r10/lib.ts'
const j = (...p: string[]) => p.join(''), b = '\\'
S.JWT = j('ey', 'JhbGciOiJIUzI1', 'NiJ9', '.', 'eyJzdWIiOiIxMjM0', 'NTY3ODkwIn0', '.', 'dozjgNryP4J3jVmN', 'HL0w5N_XgL0n3I9P')
const cnt: Record<string, number> = {}
for (const e of ['e', '033', 'x1b', 'u001b']) for (const c of ['(B', `]8;;h${b}a`, '[m']) for (const doc of [false, true]) for (const i of [9, 20, 40, 60]) {
  const raw = `see ${b}${e}]8;;h${b}${e}${b}${S.JWT.slice(0, i)}${b}${e}${c}${S.JWT.slice(i)} end`, t = doc ? JSON.stringify({ a: raw }) : raw
  for (const f of Object.keys(FN)) { const n = FN[f]!('NEW', t).s; for (const v of ['V040', 'RC8', 'BEFORE'] as const) if (leak(FN[f]!(v, t).s, n)) { const k = `${v} code ${c.slice(0, 2)} ${doc ? 'json' : 'plain'} ${f}`; cnt[k] = (cnt[k] ?? 0) + 1 } }
  if (e === 'e' && c === '(B' && doc && i === 9) show('redactJsonLine', t)
}
console.log('of 16 each', JSON.stringify(cnt, null, 1))
console.log('mysql inner'); show('redactText', JSON.stringify(['["mysql -p",28460715938264,"y"]'])); show('redactText', JSON.stringify(['["curl -u me:",28460715938264,"y"]']))
S.N1 = '28460715938264'
console.log('copy'); show('redactText', `["password=",${S.N1},"y"] and ${S.N1}`); show('redactText', `["password=",${S.N1}] and`); show('redactText', `{"password=":${S.N1}}`); show('redactText', `["password=",12,404,"y",${S.N1}]`)
for (const t of [`["password=",1e5000,"y"]`, `["password=",-123,"y"]`, `["password=",2026-12-26,"y"]`, `{"Enter password:":1700000000,"id":"x"}`]) show('redactText', t)
