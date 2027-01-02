import { FN, VS, P, j, mask } from './lib.ts'
const z = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), sp = (t: string) => [...mask(t, [z])].join(' ')
for (const t of [`use ${z} MIDDLE\ncurl -u API_KEY=${z} h\nlast`, `curl -u API_KEY=${z} h`]) for (const v of VS) { const a = P[v].redact(t).text, b = P[v].redact(a); console.log(v.padEnd(5), 'second redact unchanged', a === b.text, 'hits of the second', JSON.stringify(b.hits), sp(b.text)) }
const M = P.NEW.redact(`API_KEY=${z}`).text.slice(8), tc = await import(process.env.VERSIONS + '/vb/core/tool-contexts.ts'), t = `curl -u API_KEY=${M} h`
console.log('tool values that start inside the mark', tc.toolValues(t).map((v: any) => [v.start - 16, v.end - 16, M.length].join('/')).join(' '))
