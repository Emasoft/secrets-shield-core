import { readFileSync, writeFileSync } from 'node:fs'
const R = import.meta.dir, f = R + '/inst/core/patterns.ts'; let s = readFileSync(f, 'utf8')
const a = "if (propagates(value) && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) found.set(value, 'assignment')\n      }\n    }"
if (s.split(a).length !== 2) throw new Error('place')
s = s.replace(a, () => a.replace("found.set(value, 'assignment')", "{ found.set(value, 'assignment'); (globalThis as any).REC?.push(value) }").replace('if (prop', '(globalThis as any).OVER = ((globalThis as any).OVER ?? 0) + 1\n        if (prop'))
writeFileSync(f, s)
let r = readFileSync(R + '/real.ts', 'utf8').replace("process.env.VERSIONS + '/524215f1/core/patterns.ts'", "'./inst/core/patterns.ts'").replace("const until =", "const G = globalThis as any; G.REC = []; let recorded = 0\nconst until =")
r = r.replace('try { b = N', 'G.REC = []; try { b = N').replace("if (doc(t) && doc(a)", "if (G.REC.length) { recorded++; for (const v of new Set<string>(G.REC)) console.log('RECORDED', x, 'length', v.length, 'shape', shape(v), 'places in the text', t.split(v).length - 1) }\n    if (doc(t) && doc(a)").replace('seen, read, bytes', 'overlaps: G.OVER ?? 0, recorded, seen, read, bytes').replace("|Library|", "|Library|r11|")
writeFileSync(R + '/real2.ts', r)
