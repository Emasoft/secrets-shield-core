import { S, judge, show, FN, P, VS } from './lib.ts'
const { MIX, HEX, WEAK, WEAKB, SLUG, LET, DIG, GH, NPM, HF, DOP } = S as Record<string, string>
const E = '\x1b', m = E + '[m', bs = '\\'
const C: Record<string, string> = {}
// scheme limit: a token cut early, glued to a word by a code, in front of ://
for (const [k, t] of Object.entries({ GH, NPM, HF, DOP })) for (const at of [5, 9]) {
  C[`scheme ${k} ${at} real`] = `word${m}${t!.slice(0, at)}${m}${t!.slice(at)}://user@host end`
  C[`scheme ${k} ${at} pw`] = `word${m}${t!.slice(0, at)}${m}${t!.slice(at)}://user:${MIX}@host end`
}
C['scheme bare word'] = `word${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://x`
C['scheme two tokens'] = `${NPM!.slice(0, 9)}${m}${NPM!.slice(9)}${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://x`
// numbers of cookies: copies
for (const [n, d] of Object.entries({ same: `{"Cookie: session=":${DIG},"pin":${DIG},"x":1}`, two: `["Cookie: session=",${DIG},"x",${DIG},"y"]`, plaincopy: `{"Cookie: session=":${DIG},"x":1}\n{"id":${DIG},"y":2}`, text: `["Cookie: session=",${DIG},"x"]\nuse ${DIG} now`, str: `{"Cookie: session=":${DIG},"note":"pin:${DIG},x"}` })) { C['cookie number ' + n] = d; C['cookie number nested ' + n] = d.split('\n').map(l => JSON.stringify({ d: l })).join('\n') }
C['cookie number curl'] = `["curl -b session=",${DIG},"x"]`
C['cookie number spaced'] = `{"Cookie: session=" : ${DIG}}`
C['cookie number float'] = `{"Cookie: session=":${DIG}.5e3}`
C['cookie number nl'] = `{"Cookie: session=":${DIG}\n}`
// broken link
for (const e of ['u001b', 'e', 'x1b', '033', 'u001B']) for (const n of [1, 2, 4]) for (const tail of ['[0m', '(B', '']) {
  const w = bs.repeat(n) + e
  C[`broken link ${e} ${n} ${tail}`] = `see ${GH!.slice(0, 12)}${w}]8;;h${w}${w}${tail}${GH!.slice(12)} end`
  C[`broken link pw ${e} ${n} ${tail}`] = `password=${MIX!.slice(0, 7)}${w}]8;;h${w}${w}${tail}${MIX!.slice(7)}`
}
const inner = (t: string) => JSON.stringify({ a: JSON.stringify({ b: t, c: 1 }) })
for (const tail of ['[0m', '(B', '']) for (const [k, t] of Object.entries({ GH, MIX })) { const x = `${k === 'MIX' ? 'password=' : ''}${t!.slice(0, 9)}${E}]8;;h${E}${E}${tail}${t!.slice(9)} end`; C[`broken link in doc ${k} ${tail}`] = JSON.stringify({ b: x }); C[`broken link in inner doc ${k} ${tail}`] = inner(x); C[`broken link in inner 3 ${k} ${tail}`] = JSON.stringify([inner(x)]) }
// covers
for (const q of ['"', "'"]) for (const [k, v] of Object.entries({ MIX, WEAK, WEAKB, SLUG, LET, DIG })) {
  const o = q === '"' ? "'" : '"'
  C[`list copies ${q} ${k}`] = `[\n  ${q}DB_PASSWORD=${v}${q},\n  ${q}${v}${q},\n ${o}${v}${o}, \\${q}${v}\\${q} ${v}%22 ${v}\n]`
  C[`list trailing bs ${q} ${k}`] = `[\n  ${q}DB_PASSWORD=${v}\\\\${q},\n  ${q}x ${v}\\\\${q}\n]`
  C[`curl codes ${q} ${k}`] = `curl \\\n${q}API_KEY=${v}${q}\n${q} -b session=${HEX!.slice(0, 9)}${m}${HEX!.slice(9)}${q}`
  C[`curl codes2 ${q} ${k}`] = `curl \\\n${q}API_KEY=${v}${q}\n${q} -b session=${m}${HEX}${m}${q}`
  C[`curl codes3 ${q} ${k}`] = `${m}curl \\\n${q}API_KEY=${v}${q}\n${q} -u me:${MIX!.slice(0, 5)}${m}${MIX!.slice(5)}${q}`
  C[`mysql ${q} ${k}`] = `mysql -p\\\n${q}API_KEY=${v}${q}\n${q} -p${HEX}${q}`
  C[`jsonl after ${q} ${k}`] = `[\n${q}API_KEY=${v}${q},\n]\n${JSON.stringify({ a: v, b: `x "${v}" y`, c: `'${v}'` })}`
  C[`nested ${q} ${k}`] = JSON.stringify({ a: `[\n${q}API_KEY=${v}${q},\n${q}${v}${q}]`, b: `${v}`, c: `z ${q}${v}${q}` })
  C[`nested2 ${q} ${k}`] = JSON.stringify({ z: C[`nested ${q} ${k}`] })
  for (const p of ['\ue000', '\ue001', '\ue000\ue001', '\ue000\ue001\ue002']) C[`pua ${p.length}${p === '\ue001' ? 'b' : ''} ${q} ${k}`] = `${p}\n${q}API_KEY=${v}${q},\n${q}${v}${p}${q}\n\\n${GH}`
}
const only = process.argv[2] ?? ''
let bad = 0, n = 0
for (const [name, t] of Object.entries(C)) {
  if (!name.startsWith(only)) continue
  n++
  const r = judge(t)
  if (r.length) { bad++; console.log(`\n# ${name}: ${r.join(' ')}`); if (process.argv[3] !== 'q') show(r[0]!.split(':')[0]!, t) }
  const once = FN.redact!('NEW', t).s
  if (FN.redact!('NEW', once).s !== once) console.log(`~ second pass differs: ${name}`)
}
console.log(`${n} cases, ${bad} with a difference`)
