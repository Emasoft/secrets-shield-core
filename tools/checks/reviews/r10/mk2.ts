let t = await Bun.file('fuzz.ts').text()
const i = t.indexOf('const until =')
t = t.slice(0, i) + `import { VS, leak } from './lib.ts'
let n = 0, changed = 0; const c: Record<string, number> = {}
const until = Date.now() + secs * 1000
while (Date.now() < until) {
  const t = text(gen()); n++
  const a = FN.redactText!('NEW', t); if (a.err) continue
  const b = FN.redactText!('NEW', a.s); if (b.s === a.s) continue
  changed++
  const more = leak(a.s, b.s) ? 'SHOWS MORE' : 'shows no more'
  const less = leak(b.s, a.s) ? 'hides more' : 'same secrets'
  const old = VS.filter(v => { const x = FN.redactText!(v, t); return v !== 'NEW' && !x.err && FN.redactText!(v, x.s).s !== x.s })
  const k = more + ', ' + less + ', also changed in: ' + (old.join('+') || 'none'); c[k] = (c[k] ?? 0) + 1
}
console.log(mode, process.argv[3], n, 'texts', changed, 'changed', JSON.stringify(c, null, 1))
`
await Bun.write('second.ts', t)
