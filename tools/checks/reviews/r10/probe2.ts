import { S, judge, show, deepDocs, FN, VS } from './lib.ts'
const { MIX, GH, HF, NPM, LET, WEAK, SLUG, DIG } = S as Record<string, string>
const E = '\x1b', m = E + '[m', D = ['8261', '9374', '0529', '61738'].join('')
const T: Array<[string, string]> = []
const add = (f: string, t: string) => T.push([f, t])
add('redact', `${GH!.slice(0, 5)}${m}${GH!.slice(5)}${m}https://`)
add('redactText', JSON.stringify({ a: `${NPM!.slice(0, 9)}${m}${NPM!.slice(9)}${m}https://h` }))
for (const c of ['curl -b token=', 'Cookie: token=', 'curl --cookie session=']) { const d = `["${c}",${DIG},"y"]`; add('redact', d); add('redactText', d); add('redactText', JSON.stringify([d])); add('redactDeep', JSON.stringify([d])); add('redactJsonLine', JSON.stringify([d])) }
add('redactText', `{"Cookie":${JSON.stringify(`["password=",${DIG},"y"]`)}}`)
for (const v of [LET, WEAK, MIX, SLUG]) for (const b of ['\\', '\\\\']) for (const s of [`"token=${v}${b}"\n${v}"`, `"token=${v}${b}"\n"${v}${b}"`, `"token=${v}${b}"\n${v}${b}`]) { add('redact', s); add('redactText', JSON.stringify({ a: s })); add('redactText', JSON.stringify([JSON.stringify({ a: s })])) }
for (const [f, t] of T) { const r = judge(t); console.log(`\n${f}: ${r.join(' ') || '-'} docs in/${VS.join('/')} ${deepDocs(t)}/${VS.map(v => deepDocs(FN[f]!(v, t).s)).join('/')}`); if (r.length) show(f, t) }
