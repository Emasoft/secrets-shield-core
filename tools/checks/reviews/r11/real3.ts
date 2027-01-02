// real files: c96a36d0 against 524215f1. Prints shapes only, never text.
import { readFileSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const O = await import(process.env.VERSIONS + '/c96a36d0/core/patterns.ts'), N = await import('./inst/core/patterns.ts')
const await0: Array<[string, any]> = [['inst', await import('./inst/core/patterns.ts')], ['NEW', await import(process.env.VERSIONS + '/524215f1/core/patterns.ts')], ['c96a', await import(process.env.VERSIONS + '/c96a36d0/core/patterns.ts')], ['RC8', await import(process.env.VERSIONS + '/final44/core/patterns.ts')]]
const G = globalThis as any; G.REC = []; let recorded = 0
const until = Date.now() + Number(process.argv[2]) * 1000, roots = process.argv.slice(3)
const TOOL = /sshpass|mysql|mariadb|curl[^\n]{0,200} (?:-u|--user|-b|--cookie)|docker[^\n]{0,40}login|openssl|machine [^\n]{1,80} password|config set|[?&][a-z_]*(?:token|key|password)=/i
const shape = (s: string) => s.replace(/[a-z]+/g, 'a').replace(/[A-Z]+/g, 'A').replace(/\d+/g, '9').replace(/\n/g, '\\n').slice(0, 60)
const doc = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
let seen = 0, read = 0, bytes = 0, diff = 0, json = 0, thrown = 0, out = false; const ext: Record<string, number> = {}
const walk = (d: string, depth: number): void => {
  if (depth > 9 || Date.now() > until) return
  let es; try { es = readdirSync(d, { withFileTypes: true }) } catch { return }
  for (const e of es) {
    if (Date.now() > until) { out = true; return }
    if (e.isSymbolicLink() || /^(?:\.git|target|Library|r11|\.env.*|\.ssh|\.gnupg|\.aws|credentials.*)$/.test(e.name)) continue
    const p = join(d, e.name)
    if (e.isDirectory()) { walk(p, depth + 1); continue }
    if (!/\.(?:md|sh|bash|zsh|ya?ml|json|jsonl|ts|js|py|rb|txt|log|toml|cfg|conf|fish|html|rst|1|patch)$/.test(e.name)) continue
    let t: string; try { const z = statSync(p).size; if (z > 400000 || z < 20) continue; t = readFileSync(p, 'utf8') } catch { continue }
    seen++; if (!TOOL.test(t)) continue
    read++; bytes += t.length; const x = e.name.split('.').at(-1)!; ext[x] = (ext[x] ?? 0) + 1
    let a, b; try { a = O.redactText(t).text } catch { continue } G.REC = []; try { b = N.redactText(t).text } catch (e) { thrown++; console.log('THROW', p, String(e).slice(0, 20), (e as Error).stack?.split('\n').slice(1, 4).map(q => q.trim().replace(/^.*r11/, '')).join(' <- ')); const X = await0; for (const [n, m] of X) { try { m.redactText(t); console.log('  ', n, 'ok') } catch (g) { console.log('  ', n, 'throws', (g as Error).name) } } continue }
    if (G.REC.length) { recorded++; for (const v of new Set<string>(G.REC)) console.log('RECORDED', x, 'length', v.length, 'shape', shape(v), 'places in the text', t.split(v).length - 1) }
    if (doc(t) && doc(a) && !doc(b)) { json++; console.log('JSON broken', x) }
    const tl = t.split('\n'), al = a.split('\n'), bl = b.split('\n')
    if (x === 'jsonl' && al.length === bl.length) al.forEach((l: string, i: number) => { if (l !== bl[i] && doc(l) && !doc(bl[i])) { json++; console.log('JSON line broken') } })
    if (a !== b) { diff++; al.forEach((l: string, i: number) => { if (l !== bl[i]) { let k = 0; while (l[k] === bl[i]?.[k]) k++; console.log('DIFF', x, 'line', i + 1, 'shape of old text at the place:', shape(l.slice(Math.max(0, k - 12), k + 40)).replaceAll('A-A:a', 'MARK')) } }) }
  }
}
for (const r of roots) walk(r, 0)
console.log(JSON.stringify({ overlaps: G.OVER ?? 0, recorded, seen, read, bytes, diff, json, thrown, timeUp: out, ext }))
