import { S, judge, show } from './lib.ts'
const { MIX, GH, HF, DOP, NPM } = S as Record<string, string>
const E = '\x1b', m = E + '[m', D = ['8261', '9374', '0529', '61738'].join(''); S.LONGDIG = D
const T: Array<[string, string]> = [
  ['redact', `a${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://`], ['redact', `a${m}${DOP!.slice(0, 9)}${m}${DOP!.slice(9)}://`], ['redact', `a${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}`],
  ['redact', `a${m}password=${MIX!.slice(0, 5)}${m}${MIX!.slice(5)}${'x1'.repeat(9)}://`],
  ['redact', `a${m}password=${MIX!.slice(0, 5)}${m}${MIX!.slice(5)}${'x1'.repeat(9)}://h/`],
  ['redact', `${GH!.slice(0, 12)}\\u001b]\\u001b\\u001b${GH!.slice(12)}`], ['redact', `password=${MIX!.slice(0, 7)}\\u001b]\\u001b\\u001b${MIX!.slice(7)}`],
  ['redactText', JSON.stringify({ b: `password=${MIX!.slice(0, 7)}${E}]${E}${E}${MIX!.slice(7)}` })], ['redactText', JSON.stringify({ b: `${GH!.slice(0, 12)}${E}]8;;h${E}${E}${GH!.slice(12)}` })],
  ['redactJsonLine', JSON.stringify({ b: `${GH!.slice(0, 12)}${E}]8;;h${E}${E}${GH!.slice(12)}` })],
  ['redact', `{"Cookie: session=":${D},"pin":${D},"x":1}`], ['redactText', `{"Cookie: session=":${D},"x":1}\n{"id":${D},"y":2}`], ['redactText', `{"Cookie: session=":${D},"x":"a:${D},b"}`], ['redactJsonLine', `{"Cookie: session=":${D},"pin":${D},"x":1}`],['redactText', `["Cookie: session=",${D},"x",${D},"y"]`],
]
for (const [f, t] of T) { console.log(`\n${f}: ${judge(t).join(' ')}`); show(f, t) }
