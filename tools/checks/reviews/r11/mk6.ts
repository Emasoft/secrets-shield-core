import { readFileSync, writeFileSync } from 'node:fs'
const f = import.meta.dir + '/inst/core/patterns.ts'; const s = readFileSync(f, 'utf8'); const a = '\n        (globalThis as any).OVER'
if (s.split(a).length !== 2) { console.log('place', s.split('(globalThis as any).OVER').length) }
writeFileSync(f, s.replace(/\(globalThis as any\)\.OVER = /, () => ';(globalThis as any).OVER = '))
