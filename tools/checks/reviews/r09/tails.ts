// A: every combination of lead, quote, sign, value end, tail and next line; secrets whose copies are hunted
import { S, NEW, OLD, leaks, maskAll, isDoc, cpu } from './lib.ts'
const v = S.MIX!, w = S.HEX!, x = S.B64!
const heads = ['', 'curl \\\n', "sh -c '\n", 'curl -H "\n', 'mysql \\\n', '[\n', 'x="\n']
const tails = ['', ',', ';', ' # token=' + w, ' # token="' + w, " // password='" + w + "'", ', # Cookie: session=' + w, ' # curl -b session=' + w, ' # mysql -p' + w, ', // sshpass -p "' + w, ' # "token": "' + w + '"', ' # ' + w + '"', " # curl -u 'me:" + w]
const nexts = ['', '"token=' + w + '"', '"password": "' + w + '"', '-p' + w, '-b session=' + w, '-b "session=' + w + '"', '" -b session=' + w, "' -p" + w, 'Cookie: session=' + w, 'mysql -p"' + w, 'session=' + x, '" -u me:' + w, 'AWS_SECRET_ACCESS_KEY="' + x + '"', '": "' + w + '"', 'token: "' + w]
let n = 0, differ = 0, bad = 0
const t0 = cpu()
const shown = new Set<string>()
for (const h of heads) for (const q of ['"', "'"]) for (const sign of ['=', ': ']) for (const end of [q, '\\' + q, '\\\\' + q, q + q, '"' + q, "'" + q]) for (const tail of tails) for (const nx of nexts) {
  if (cpu() - t0 > 50) break
  const t = h + '  ' + q + 'API_KEY' + sign + v + end + tail + '\n' + nx + '\n'
  n++
  for (const api of ['redact', 'redactText', 'redactAnsi']) {
    const o = OLD[api]!(t), k = NEW[api]!(t)
    if (o.s !== k.s) differ++
    const l = leaks(o.s, k.s)
    if (l !== undefined || (k.err && !o.err)) { bad++; const m = `${api}:${l}: ${JSON.stringify(maskAll(t))}\n   old ${JSON.stringify(maskAll(o.s))}\n   new ${JSON.stringify(maskAll(k.s))}`; const key = api + JSON.stringify([h, tail, nx].map(maskAll)); if (shown.size < 40 && !shown.has(key)) { shown.add(key); console.log(m.replaceAll('=', '~')) } }
  }
}
console.log(`texts ${n}, api outputs that differ ${differ}, leaks or new throws ${bad}, cpu ${(cpu() - t0).toFixed(1)}s`)
