// F-A and F-B with whole secrets: where RC8 hides 6+ characters that NEW shows
import { S, FN, strip, show, leak, type V } from '../r10/lib.ts'
const j = (...p: string[]) => p.join('')
S.JWT = j('ey', 'JhbGciOiJIUzI1', 'NiJ9', '.', 'eyJzdWIiOiIxMjM0', 'NTY3ODkwIn0', '.', 'dozjgNryP4J3jVmN', 'HL0w5N_XgL0n3I9P')
const b = '\\'
for (const [nm, link] of Object.entries({ 'u esc-esc-bs2': `${b}u001b]8;;h${b}u001b${b}u001b${b}${b}`, 'x esc-esc-bs2': `${b}x1b]8;;h${b}x1b${b}x1b${b}${b}`, 'e esc-esc-bs1': `${b}e]8;;h${b}e${b}e${b}`, 'n2': `${b}${b}u001b]8;;h${b}${b}u001b${b}${b}u001b${b}${b}${b}${b}` })) for (const [k, s] of Object.entries(S)) for (const [pn, pre] of [['bare', 'see '], ['name', 'password=']] as const) {
  const at: Record<string, number[]> = { V040: [], RC8: [], BEFORE: [] }
  for (let i = 0; i <= s.length; i++) { const t = pre + s.slice(0, i) + link + s.slice(i) + ' end'; const n = FN.redactText!('NEW', t); for (const v of Object.keys(at)) if (leak(FN.redactText!(v as V, t).s, n.s)) at[v]!.push(i) }
  if (Object.values(at).some(x => x.length)) console.log(nm, k, pn, 'len', s.length, 'cuts:', JSON.stringify(at))
}
const L = `${b}u001b]8;;h${b}u001b${b}u001b${b}${b}`
for (const t of [`see ${S.GH!.slice(0, 30)}${L}${S.GH!.slice(30)} end`, `see ${S.GH}${L} end`, `password=${S.GEN ?? S.MIX!.slice(0, 5)}${L}${S.MIX!.slice(5)} end`]) for (const f of ['redactText', 'redactAnsi']) { console.log('\n' + f); show(f, t) }
for (const [t, f] of [['{"a":"' + S.GH!.slice(0, 40) + `${b}u001b]8;;${b}u001b${b}n"}`, 'redactText'], ['{"a":"' + S.GH! + `${b}u001b]8;;${b}u001b${b}n"}`, 'redactJsonLine'], ['{"a":"' + S.GH!.slice(0, 24) + b.repeat(16) + '033]8;;' + b.repeat(16) + `u001B${b}n"}`, 'redactText']] as const) { console.log('\nJSON ' + f); show(f, t) }
