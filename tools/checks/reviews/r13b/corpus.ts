// Real files. For B: every line with a judged name right behind < or > is run through NEW and noB, OLD, V040. For A: each JSON file through redactDeep, NEW against noA and against redactJsonLine.
import { NEW, OLD, V040, NOA, NOB, eq, HERE, strings } from './lib'
import { readdirSync, statSync, realpathSync, readFileSync, existsSync } from 'node:fs'
const [part, parts] = [Number(process.argv[2]), Number(process.argv[3])], end = Date.now() + 55000
const roots = process.argv.slice(4)
const stateFile = `${HERE}/corpus-${part}.json`
const st: any = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { next: 0, files: 0, bytes: 0, bLines: 0, bFiles: 0, json: 0, jsonStrings: 0, hitsB: [], hitsA: [], done: false }
const listFile = `${HERE}/list-${part}.txt`
let list: string[]
if (existsSync(listFile)) list = readFileSync(listFile, 'utf8').split('\n')
else {
  list = []; const seen = new Set<string>(); const stack = [...roots]; let i = 0
  while (stack.length) { const d = stack.pop()!; let real; try { real = realpathSync(d) } catch { continue } if (seen.has(real)) continue; seen.add(real)
    let es; try { es = readdirSync(d, { withFileTypes: true }) } catch { continue }
    for (const e of es) { const p = d + '/' + e.name; if (/^\.env|credential.*\.json$|\.pem$|\.key$/i.test(e.name)) continue; let dir = e.isDirectory(), file = e.isFile(); if (e.isSymbolicLink()) { try { const s = statSync(p); dir = s.isDirectory(); file = s.isFile() } catch { continue } } if (dir) stack.push(p); else if (file && !/\.(png|jpe?g|gif|woff2?|ttf|node|a|dylib|so|gz|zip|wasm|ico|mo|gmo|pyc|jar|bin|o|zst|webp|pdf)$/i.test(e.name) && i++ % parts === part) list.push(p) } }
  await Bun.write(listFile, list.join('\n'))
}
const BEHIND = /[<>][A-Za-z_][A-Za-z0-9_.-]*[=:]/, WORD = /[<>][A-Za-z0-9_.-]*(?:secret|token|pass|pwd|key|cred|auth|sess)[A-Za-z0-9_.-]*[=:]/i
const shape = (s: string) => s.replace(/[A-Za-z]{4,}/g, m => /^(password|token|secret|key|pass|session|credentials|input|span|label|string|div|code|apikey|value|class)$/i.test(m) ? m : 'a' + m.length).replace(/\d{2,}/g, m => '9' + m.length)
for (; st.next < list.length && Date.now() < end; st.next++) {
  const p = list[st.next]!; let t: string
  try { const s = statSync(p); if (s.size > 400000 || s.size === 0) continue; t = readFileSync(p, 'utf8') } catch { continue }
  if (t.includes('\0')) continue
  st.files++; st.bytes += t.length
  if (WORD.test(t)) { st.bFiles++
    for (const [n, line] of t.split('\n').entries()) if (WORD.test(line)) { st.bLines++
      const a = NEW.redact(line).text, b = NOB.redact(line).text
      if (a !== b) { let i = 0; while (a[i] === b[i]) i++; st.hitsB.push({ p, n: n + 1, old: OLD.redact(line).text === line, v040: V040.redact(line).text === line, around: shape(line.slice(Math.max(0, i - 40), i + 30)) }) } } }
  if (/\.(json|webmanifest|map|jsonc)$/.test(p) || /^\s*\{/.test(t) && t.length < 200000) { let v: any; try { v = JSON.parse(t) } catch { continue } if (!v || typeof v !== 'object') continue
    st.json++; st.jsonStrings += strings(v).length
    const a = NEW.redactDeep(v)
    const paths: any[] = []; let need = NEW.countOf(a.hits) > 0; if (!need) continue
    const b = NOA.redactDeep(v); const o = OLD.redactDeep(v)
    const walk = (x: any, y: any, w: any, src: any, k: string) => { if (typeof x === 'string') { if (x !== y) paths.push({ k, len: src.length, oldSame: w === src, src: shape(src).slice(0, 60) }) } else if (x && typeof x === 'object') for (const q of Object.keys(x)) walk(x[q], y[q], w[q], src[q], Array.isArray(x) ? k + '[]' : q) }
    walk(a.value, b.value, o.value, v, '')
    let line = 0; if (paths.length) try { line = NEW.countOf(NEW.redactJsonLine(JSON.stringify(v)).hits) } catch { line = -1 }
    if (paths.length || (eq(a.value, v))) st.hitsA.push({ p, paths, line, onlyHits: eq(a.value, v) })
  }
}
st.done = st.next >= list.length; st.total = list.length
await Bun.write(stateFile, JSON.stringify(st, null, 1))
console.log(part, st.next, '/', list.length, 'files', st.files, 'MB', (st.bytes / 1e6).toFixed(1), 'bLines', st.bLines, 'hitsB', st.hitsB.length, 'json', st.json, 'strings', st.jsonStrings, 'hitsA', st.hitsA.length)
