// quote parity of A in texts whose quotes are all closed: a command written in pieces, one string on each line
import { S, NEW, OLD, leaks, maskAll, cpu } from './lib.ts'
const v = S.MIX!, w = S.HEX!
const t0 = cpu()
let n = 0, bad = 0
const kinds = new Map<string, number>()
for (const q of ['"', "'"]) for (const open of ['', '[\n', 'cmd = (\n', 'run(\n']) for (const cmd of ['curl ', 'sudo curl ', '$ curl ', 'time curl -s ', 'run mysql ', 'mysql ', 'sudo sshpass ', 'x docker login ', 'run openssl enc -aes256 ']) for (const quoted of [true, false]) for (const join of ['\n', ',\n', ' \\\n', ' +\n']) for (const mid of [`API_KEY=${v}`, `export API_KEY=${v}`, `API_KEY: ${v}`]) for (const flag of [' -b session=', '-b session=', ' -u me:', ' -p', '-p', ' -k ', ' -H Cookie: session=', ' --password=']) for (const cont of [',\n', '\n']) {
  const c = quoted ? q + cmd + q : cmd
  const t = open + c + join + q + mid + q + cont + q + flag + w + q + '\n' + (open === '' ? '' : ')\n')
  n++
  const o = OLD.redact!(t).s, k = NEW.redact!(t).s
  if (leaks(o, k) === undefined) continue
  bad++
  const key = [quoted, cmd, join, flag].map(x => JSON.stringify(x)).join(' ')
  if (!kinds.has(key) && kinds.size < 4) console.log(`${JSON.stringify(maskAll(t))}\n   old ${JSON.stringify(maskAll(o))}\n   new ${JSON.stringify(maskAll(k))}`.replaceAll('=', '~'))
  kinds.set(key, (kinds.get(key) ?? 0) + 1)
}
console.log(`texts ${n}, with a leak ${bad}, cpu ${(cpu() - t0).toFixed(1)}s`)
for (const [k, c] of kinds) console.log(c, k)
