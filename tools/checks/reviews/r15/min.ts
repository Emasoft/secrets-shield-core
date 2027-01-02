import { judge, FN, VS, docs, mask, last } from './lib.ts'
const [, , file, f, cls] = process.argv as string[], { t, sec } = await Bun.file(file!).json()
const bad = (x: string) => judge(x, sec, [f!]).some(y => y.includes(cls!))
console.log('reproduces', bad(t), t.length)
let s: string = t
for (let size = s.length >> 1; size >= 1; size = size > 1 ? size >> 1 : 0) for (let i = 0; i + size <= s.length; ) { const q = s.slice(0, i) + s.slice(i + size); if (bad(q)) s = q; else i += size > 8 ? size >> 1 : 1 }
const sp = (x: string) => [...mask(x, sec)].join(' ')
console.log('in   ', sp(s)); for (const v of VS) { const o = FN[f!]!(v, s)!; console.log(v.padEnd(5), docs(o), '/', docs(s), sp(o)) }
