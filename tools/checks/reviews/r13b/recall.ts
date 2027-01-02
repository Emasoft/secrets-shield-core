// Recall of the prefilter of corpus.ts, and B on every line with a name and a sign right behind < or >, whatever the name.
import { NEW, NOB } from './lib'
import { readFileSync, statSync } from 'node:fs'
const end = Date.now() + 55000, WORD = /[<>][A-Za-z0-9_.-]*(?:secret|token|pass|pwd|key|cred|auth|sess)[A-Za-z0-9_.-]*[=:]/i, ANY = /[<>][A-Za-z_][A-Za-z0-9_.-]*[=:]/
const by: Record<string, number[]> = {}; let missed = 0
const files = [0, 1, 2].flatMap(i => readFileSync(`${import.meta.dir}/list-${i}.txt`, 'utf8').split('\n')).filter(p => /\.(html?|xml|jsx|tsx|vue|svelte|java|hpp|h|cpp|cc|svg|sh|bash|zsh|log|md|xsl|xsd)$/i.test(p))
let s = 7; const next = () => (s = (s * 1103515245 + 12345) % 2147483648)
for (let k = 0; k < 400000 && Date.now() < end; k++) { const p = files[next() % files.length]!; let t; try { if (statSync(p).size > 400000) continue; t = readFileSync(p, 'utf8') } catch { continue }
  const e = p.split('.').pop()!.toLowerCase(), c = (by[e] ??= [0, 0, 0, 0]); c[0]!++
  for (const l of t.split('\n')) if (ANY.test(l) && l.length < 20000) { c[1]!++; if (WORD.test(l)) c[2]!++; if (NEW.redact(l).text !== NOB.redact(l).text) { c[3]!++; if (!WORD.test(l)) missed++ } } }
console.log('kind: files drawn, lines with name and sign behind a bracket, of these with a judged word, changed by B'); console.log(JSON.stringify(by)); console.log('changed but missed by the prefilter', missed, 'files of these kinds in the list', files.length)
