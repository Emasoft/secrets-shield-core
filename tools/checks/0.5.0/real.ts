import { readFileSync } from 'fs'
const [old, neu, ...files] = process.argv.slice(2)
const O = await import(`${old}/core/patterns.ts`), A = O.redact, B = (await import(`${neu}/core/patterns.ts`)).redact
const M: string = O.mark('assignment')
const F = String.raw`(?:sk-(?:(?:ant|proj|svcacct|admin)-)?|hf_|AKIA|ASIA|AIza|GOCSPX-|ya29\.|1//0|do[opr]_v1_|gh[pousr]_|github_pat_|gl[a-z]{2,5}-|GR1348941|npm_|dckr_[a-z]+_|pypi-AgE|SG\.|xox[a-z]-|xapp-|[sr]k_(?:live|test)_|whsec_|eyJ)`
const bare = new RegExp(String.raw`^\(?(?:\?:)?${F}(?:\|${F})*\)?$`)
const end = Date.now() + 100000
const r = { read: 0, notReached: 0, tooBig: 0, filesChanged: 0, linesChanged: 0, valuesNowVisible: 0, notABarePrefix: 0, newlyHidden: 0, unaligned: 0 }
for (const f of files) {
  if (Date.now() > end) { r.notReached++; continue }
  let t = ''; try { t = readFileSync(f, 'utf8') } catch { continue }
  if (!/["'`]\s*,\s*[bru]*["'`]/.test(t)) continue
  if (t.length > 1000000) { r.tooBig++; continue }
  r.read++
  const a: string = A(t).text, b: string = B(t).text
  if (a === b) continue
  r.filesChanged++
  const la = a.split('\n'), lb = b.split('\n')
  if (la.length !== lb.length) { r.unaligned++; continue }
  la.forEach((x, i) => {
    if (x === lb[i]) return
    r.linesChanged++
    let at = 0, y = lb[i]!
    const parts = x.split(M)
    if (!y.startsWith(parts[0]!)) { r.unaligned++; return }
    at = parts[0]!.length
    for (let k = 1; k < parts.length; k++) {
      if (y.startsWith(M + parts[k], at)) { at += M.length + parts[k]!.length; continue }
      const to = parts[k] === '' ? y.length : y.indexOf(parts[k]!, at)
      if (to < 0) { r.unaligned++; return }
      r.valuesNowVisible++
      if (!bare.test(y.slice(at, to))) r.notABarePrefix++
      at = to + parts[k]!.length
    }
  })
}
console.log(JSON.stringify(r))
