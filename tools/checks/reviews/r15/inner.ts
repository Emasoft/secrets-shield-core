// weak and strong values with a quote beside them in a tool password; the copy is a member of documents, also inside strings
import { FN, VS, j, PW, docs, show, type V } from './lib.ts'
const S: Record<string, string> = { nine: j('7k2w9', 'Qz4b'), ident: j('Qm4Xv9Tz2L', 'p7Rc8Wd3'), letters: j('GhTrWqPl', 'MzNbVkXs'), slug: j('marble-otter', '-canyon-hut'), email: j('jo3hn.Xk29', '@exam.com'), hostPort: j('Kx7wq2-m9', '.r4:5432'), slash: j('/Qm4Xv9Tz2', 'Lp7Rc8Wd3=='), digits: j('47182093', '60528841'), list: j('47182093', ',60528841'), strong: j('7m4Xv9!Tz2', 'Lp7Rc8Wd3') }
const cmds: Record<string, (z: string) => string> = { "'V\"'": z => `'${z}"'`, "'\"V'": z => `'"${z}'`, "'\"V\"'": z => `'"${z}"'`, '\\"V\\"': z => `\\"${z}\\"`, '"V"': z => `"${z}"`, "'V\\\"'": z => `'${z}\\"'`, "\"'V'\"": z => `"'${z}'"`, "'{id:V}'": z => `'{"id":"${z}"}'`, "'{id:V},'": z => `'{"id":"${z}"},'`, "'k\":\"V'": z => `'k":"${z}'`, "'\"V\",'": z => `'"${z}",'` }
const copies: Record<string, (z: string) => unknown> = { member: z => ({ id: z, n: 1 }), list: z => ['a', z, 1], text: z => 'say "' + z + '" now', in1: z => JSON.stringify({ id: z, n: 1 }), in1list: z => JSON.stringify(['a', z, 1]), in2: z => JSON.stringify({ q: JSON.stringify({ id: z, n: 1 }) }), key: z => ({ [z]: 1 }), in1key: z => JSON.stringify({ [z]: 1 }), in1text: z => JSON.stringify({ q: 'say "' + z + '"' }) }
const tools = ['sshpass -p ', 'docker login -p ', 'curl -u me:', 'mysql -p']
const out = new Map<string, Set<string>>(), ex = new Map<string, string>(); let runs = 0
for (const [sn, z] of Object.entries(S)) for (const t of tools) for (const [qn, c] of Object.entries(cmds)) for (const [pn, p] of Object.entries(copies)) for (const f of ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactAll']) for (const first of [0, 1]) for (const line of f === 'redact' || f === 'redactText' ? [0, 1] : [0]) {
  const cmd = t + `DB_${PW}=` + c(z) + ' h', cp = p(z), two = [cmd, JSON.stringify([cp])], text = line ? (first ? two.reverse() : two).join('\n') : JSON.stringify(first ? { b: cp, a: cmd } : { a: cmd, b: cp }), d = docs(text); runs++
  const o = Object.fromEntries(VS.map(v => [v, FN[f]!(v, text)])) as Record<V, string | null>, n = Object.fromEntries(VS.map(v => [v, o[v] === null ? 99 : o[v]!.split(z).length - 1])) as Record<V, number>, w = Object.fromEntries(VS.map(v => [v, o[v] === null ? -1 : docs(o[v]!)])) as Record<V, number>
  const add = (k: string) => { const key = `${k} | ${qn} | ${pn} | ${f}${line ? ' lines' : ''}`; if (!out.has(key)) { out.set(key, new Set()); ex.set(key, show(f, text, [z])) } out.get(key)!.add(sn) }
  if (n.NEW > n.RC9 && n.NEW > n.V040) add('LEAK')
  if (w.NEW < d) { const b = (['RC9', 'RC8', 'V040'] as V[]).filter(v => w[v] > w.NEW); if (b.length) add('JSON whole in ' + b.join('+')) }
}
const root = process.env.NEWROOT ? '.' : 'vb'
await Bun.write(import.meta.dir + `/${root}/inner-examples.txt`, [...ex].map(([k, e]) => '# ' + k + '\n' + e).join('\n'))
console.log('runs', runs); for (const [k, s] of [...out].sort()) console.log(`${k} | ${[...s].join(',')}`)
