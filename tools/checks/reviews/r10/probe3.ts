import { S, judge, show, deepDocs, FN, VS } from './lib.ts'
const { MIX, GH, HF, NPM, LET, WEAK, SLUG, DIG, AK } = S as Record<string, string>
const E = '\x1b', m = E + '[m', c = E + '[01;31m' + E + '[K', c0 = E + '[m' + E + '[K'
const T: Array<[string, string]> = []
const add = (f: string, t: string) => T.push([f, t])
for (const at of [5, 7, 8]) { add('redact', `${NPM!.slice(0, at)}${m}${NPM!.slice(at)}${m}https://h`); add('redact', `x ${c}${NPM!.slice(0, at)}${c0}${NPM!.slice(at)} https://h`) }
add('redact', `x${m}${HF!.slice(0, 5)}${m}${HF!.slice(5)}://h`)
add('redact', `x${m}${AK!.slice(0, 5)}${m}${AK!.slice(5)}.s3.amazonaws.com.internal://h`)
add('redact', `token:${c}${GH!.slice(0, 5)}${c0}${GH!.slice(5)}://h`)
add('redact', `git+https${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}+https://h`)
add('redactText', JSON.stringify({ a: `x${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://h` }))
add('redactJsonLine', JSON.stringify({ a: `x${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://h` }))
for (const k of ['token', 'password', 'session', 'api_key']) for (const p of ['', 'x ', 'curl -b ', 'curl -H Cookie: ']) { add('redact', `["${p}${k}=",${DIG},"y"]`); add('redactText', `{"${p}${k}=":${DIG},"y":"z"}`) }
for (const b of ['BEFORE', 'RC8'] as const) void b
for (const [f, t] of T) { const r = judge(t); if (r.length) { console.log(`\n${f}: ${r.join(' ')} | vs BEFORE ${judge(t, undefined, ['BEFORE']).length}`); show(f, t) } else console.log('- ' + f + ' ' + T.findIndex(x => x[1] === t)) }
