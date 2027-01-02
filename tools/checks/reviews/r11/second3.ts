// BEFORE is c96a36d0 here
import { S, FN, VS, judge, show, mask, isDoc, pick, rnd, setSeed } from './lib2.ts'
const j = (...p: string[]) => p.join('')
S.FLO = j('-0.77152', '03012345', '678'); S.EXP = j('1.23456', '78901', 'e10'); S.DOTN = j('8261937', '.', '405218763')
const seen = new Map<string, number>(); let n = 0
const run = (tag: string, t: string) => { n++
  const r = [...judge(t), ...judge(t, undefined, ['BEFORE'])]; if (!r.length) return
  const k = tag.split('/')[0] + ' ' + [...new Set(r.map(x => x.replace(/^[^:]*:/, '')))].sort().join(' '), c = (seen.get(k) ?? 0) + 1; seen.set(k, c)
  if (c <= 2) { console.log('\n#', tag, r.join(' ')); show((r.find(x => /json|throw/.test(x)) ?? r[0]!).split(':')[0]!, t) } }
const until = Date.now() + Number(process.argv[2] ?? 60) * 1000
// part 2
const cmds = ['sshpass -p DB_PASSWORD=', 'mysql -pDB_PASSWORD=', 'curl -u me:TOKEN=', 'docker login -p password=', 'machine h password password=', "sshpass -p 'DB_PASSWORD=", 'curl --password=', 'sshpass -p x;password=']
const P2: Array<[string, string]> = []
for (const c of cmds) {
  for (const k of ['FLO', 'EXP', 'DOTN']) for (const f of [`["${c}",#,"y"],"lat":#`, `["${c}",#,"y",{"lat":#}]`, `["${c}",#,"y",#,"z"]`, `{"command":"${c}#","lat":#}`, `{"command":"${c}# h","v":[#,"#"]}`, `{"command":"${c}","n":#,"lat":#,"q":""}`]) { const t = f.replaceAll('#', S[k]!); P2.push(['num/' + k, t]); P2.push(['num/in ' + k, JSON.stringify([t])]) }
  for (const k of ['MIX', 'PUN', 'WEAK', 'GH', 'SLUG']) for (const e of ['', '\\', '\\n', '\\"', "'", ',', ';', '"', '\\\\', '\\u0041', ')', ':x', '=']) for (const f of [`${c}${S[k]}${e} h\nuse ${S[k]}${e}z and "${S[k]}\\n"`]) { P2.push(['str', f]); P2.push(['str', JSON.stringify({ command: `${c}${S[k]}${e} h`, out: `use ${S[k]}${e}\n"${S[k]}"\t${S[k]}\\` })]); P2.push(['raw', `{"command":"${c}${S[k]}${e} h","o":"${S[k]}${e}","p":"${S[k]}\\n","q":"x${S[k]}\\\\"}`]) }
}
// part 1: a text with real codes, written by JSON one to three times
const E = '\x1b', ends = [E + E + '\\', E + E, E + E + E + '\\', E + '\\' + E + '\\', E, E + E + '\\\\', E + E + '\\' + E + '[0m', E + E + '[0m', E + E + '\\' + E + ']8;;' + E + E + '\\', '\x07', E + '\\', E + E + E, E + 'P' + E + '\\']
const P1 = () => { const k = pick(['GH', 'HF', 'NPM', 'AK', 'DOP', 'MIX', 'HEX', 'PUN', 'WEAK']), s = S[k]!, cut = () => pick([E + ']8;;h' + pick(ends), E + '(B', E + '[m', E + ']8;;http://h/a?b=c' + pick(ends)]), a = rnd(s.length + 1), b = a + rnd(s.length - a + 1)
  let t = pick(['', 'see ', 'password=', 'token: ', '"', 'curl -u me:', 'sshpass -p DB_PASSWORD=']) + (rnd(3) ? '' : cut()) + s.slice(0, a) + cut() + s.slice(a, b) + (rnd(2) ? cut() : '') + s.slice(b) + (rnd(2) ? cut() : '') + pick(['', '\n', '\t', '"', '"\n', '\\', ' end', '\\n', 'end'])
  for (let i = 1 + rnd(3); i > 0; i--) t = JSON.stringify(rnd(2) ? { a: t } : [t, 'x']); return t }
if (process.argv[3] !== 'links') for (const [g, t] of P2.slice(1400)) { if (Date.now() > until) break; run(g, t) }
const m = n; setSeed(Number(process.argv[4] ?? 1) * 31)
if (process.argv[3] !== 'tools') while (Date.now() < until) run('link', P1())
console.log('tools', m, 'of', P2.length, 'links', n - m, JSON.stringify([...seen], null, 1))
