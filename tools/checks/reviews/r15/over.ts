import { FN, VS, PW, type V } from './lib.ts'
const E = '\x1b', vals = ['2026-12-26T10:07:00Z', '2026-12-26 10:07:00', '192.168.10.20:8080', '1.2.3-rc.4', 'node-22.11.0', 'v0.5.0-rc10', '47182093,60528841', '4718 2093 6052 8841', '1.23456e10', '-0.77152', 'src/app1/index2.ts', 'item2Token', 'my_table_2024', 'us-east-1a-prod', 'https://a.io/x1', 'localhost:5432', '/usr/lib/x86_64', 'jo3hn@exam.com', 'application/json', 'true', 'SELECT 1 FROM t2', 'a1b2c3d', 'Content-Type: text/html2', '12:34:56:78:9a:bc', '#1e1e2e', '100%', 'user@host1:~/dir2', '{"level":3}', '["x86_64","arm64"]', '{"region":"us-east-1a"}', '"a":1,"b":2']
const forms = [(v: string) => v, (v: string) => `'${v}'`, (v: string) => `'"${v}"'`, (v: string) => `'${v}"'`, (v: string) => `'"${v}'`, (v: string) => `\\"${v}\\"`, (v: string) => `"${E}[0m${v}"`, (v: string) => `"${v}${E}[0m"`, (v: string) => `'"${v}"},'`, (v: string) => `"[('${v}')]"`, (v: string) => `${v}${E}(B`]
const copies = [(v: string) => `see ${v} end`, (v: string) => JSON.stringify([v, 1]), (v: string) => `{"n":[${v}]}`, (v: string) => JSON.stringify({ q: JSON.stringify({ id: v }) }), (v: string) => `log ${v.slice(1, -1)} x`]
const out = new Map<string, Set<number>>(); let runs = 0
for (const v of vals) for (const [i, f] of forms.entries()) for (const t of ['sshpass -p ', 'curl -u me:', 'mysql -p', 'docker login -p ']) for (const [k, c] of copies.entries()) for (const fn of ['redact', 'redactText']) for (const json of [0, 1]) {
  const cmd = `${t}DB_${PW}=${f(v)} h`, b = c(v), text = json ? JSON.stringify({ a: cmd, b }) : cmd + '\n' + b, tail = json ? JSON.stringify(b) : b; runs++
  const s = Object.fromEntries(VS.map(x => [x, FN[fn]!(x, text)!.endsWith(tail + (json ? '}' : ''))])) as Record<V, boolean>
  if (!s.NEW && s.RC9 && s.V040) { const key = `${v} | copy ${k} | ${fn}${json ? ' json' : ''}`; if (!out.has(key)) out.set(key, new Set()); out.get(key)!.add(i) }
}
console.log('runs', runs); for (const [k, s] of out) console.log(k, '| forms', [...s].join())
