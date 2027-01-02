// hypotheses from reading the code: number-like values outside the numeric guard; a copy hidden early makes a later reading skip the rest
import { S, judge, show } from './lib.ts'
const N = 'DB_' + ['PASS', 'WORD'].join(''), J = JSON.stringify
const T: Array<[string, string]> = [
  ['list-dq', `sshpass -p ${N}="${S.LST}" ssh h\n{"l":[${S.LST}]}`], ['list-sq', J({ c: `sshpass -p ${N}='${S.LST}' ssh h`, l: 0 }).replace('"l":0', `"l":[${S.LST}]`)],
  ['list-sp', J({ c: `sshpass -p ${N}='${S.NSP}' ssh h`, l: 0 }).replace('"l":0', `"l":[${S.NSP}]`)],
  ['dotdigits', J({ c: `sshpass -p ${N}=${S.DOTD} ssh h`, l: 0 }).replace('"l":0', `"l":0${S.DOTD}`)], ['dotdigits2', `sshpass -p ${N}=${S.DOTD} ssh h\n{"l":0${S.DOTD}}`],
  ['number', J({ c: `sshpass -p ${N}=${S.DIG} ssh h`, l: 0 }).replace('"l":0', `"l":${S.DIG}`)], ['float', J({ c: `sshpass -p ${N}=${S.FLO} ssh h`, l: 0 }).replace('"l":0', `"l":${S.FLO}`)],
]
const forms: Record<string, (x: string) => string> = {
  dq: x => `run; TOKEN="${x}"`, nl: x => `x\npassword=${x}`, nlq: x => `x\npassword="${x}" y`, tab: x => `x\ttoken: ${x}`, flag: x => `r --password "${x}"`, bearer: x => `Authorization: Bearer ${x}`, url: x => `https://u:${x}@h/a`,
  cookie: x => `Cookie: session=${x}`, tool: x => `curl -u "me:${x}" h`, sp: x => `sshpass -p "${x}" h`, plain: x => `go ${x} end`, call: x => `setenv("API_KEY", "${x}")`,
}
const docs: Array<(a: string, b: string) => string> = [(a, b) => J({ a, b }), (a, b) => J({ b, a }), (a, b) => a + '\n' + b, (a, b) => b + '\n' + J([a]), (a, b) => a + '\n' + J([b]), (a, b) => 'log ' + J({ a, b }), (a, b) => J({ z: J({ a, b }) })]
const until = Date.now() + Number(process.argv[2] ?? 60) * 1000, part = Number(process.argv[3] ?? 0)
if (part === 0) for (const [n, t] of T) { console.log('\n#', n, judge(t).join(' ')); show('redactText', t); show('redactJsonLine', t) }
const G: Array<[string, string]> = []
for (const w of [S.WEAK!, S.MIX!, S.LET!]) for (const sep of ['', '-', '.', ':', '/', '+', ',', ' ', '&', '%', '\\', '$']) for (const [n, f] of Object.entries(forms))
  for (const x of [S.HEX + sep + w, w + sep + S.HEX]) for (const doc of docs) G.push([n + '/' + sep, doc(`sshpass -p ${N}=${S.HEX} ssh h`, f(x))])
const seen = new Map<string, number>(); let done = 0
for (let i = part; i < G.length && Date.now() < until; i += 3) {
  const [n, t] = G[i]!; done++
  const r = judge(t); if (!r.length) continue
  const k = n.split('/')[0] + ' ' + [...new Set(r.map(x => x.replace(/^[^:]*:/, '')))].join(' '), c = (seen.get(k) ?? 0) + 1; seen.set(k, c)
  if (c < 3) { console.log('\n#', n, r.join(' ')); show(r[0]!.split(':')[0]!, t) }
}
console.log(done, 'of', Math.ceil(G.length / 3), J([...seen], null, 1))
