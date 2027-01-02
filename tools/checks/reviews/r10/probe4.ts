import { S, judge, show } from './lib.ts'
const { MIX, HEX, PUN, LET, WEAK, SLUG, DIG, WEAKB } = S as Record<string, string>
const E = '\x1b', m = E + '[m'
const seen = new Map<string, number>()
let n = 0
const go = (tag: string, f: string, t: string) => { n++; const r = judge(t, [f]); if (!r.length) return; const b = judge(t, [f], ['BEFORE']).length ? 'not in BEFORE' : 'BEFORE too'; const k = `${tag} ${r.map(x => x.replace(/^[^:]*:/, '')).join(' ')} ${b}`; const c = (seen.get(k) ?? 0) + 1; seen.set(k, c); if (c === 1) { console.log(`\n# ${f} ${k}`); show(f, t) } }
for (const q of ['"', "'"]) for (const nl of ['\n', '\r\n']) for (const [ka, a] of Object.entries({ MIX, WEAK, SLUG, DIG, LET })) for (const w of ['', m, E + '(B']) {
  for (const [cmd, fl] of [['curl \\', ' -b session='], ['curl \\', ' --cookie token='], ['curl \\', ' -u me:'], ['mysql -p\\', ' -p'], ['openssl enc \\', ' -k ']]) for (const [kb, b] of Object.entries({ HEX, PUN, WEAKB })) {
    const x = `${cmd}${nl}${q}API_KEY=${a}${q}${nl}${q}${fl}${b!.slice(0, 5)}${w}${b!.slice(5)}${q}`
    const y = `${w}${cmd}${nl}${q}API_KEY=${a}${q}${nl}${q}${fl}${b}${q}`
    for (const t of w ? [x, y] : [x]) { go(`A ${kb} text`, 'redact', t); go(`A ${kb} line`, 'redactText', JSON.stringify({ a: t })); go(`A ${kb} line`, 'redactJsonLine', JSON.stringify({ a: t })) }
  }
  for (const pre of ['', '\\\n', 'x\n']) for (const tail of ['', q, ' ', `\n"${a}"`]) { const t = `${w}${pre}${q}API_KEY=${a}${q}\n${a}${tail}`; go(`B ${ka}`, 'redactText', JSON.stringify({ a: t })); go(`B ${ka}`, 'redactJsonLine', JSON.stringify({ a: t })); go(`B ${ka} text`, 'redact', t); go(`B ${ka} two`, 'redactText', JSON.stringify({ a: t }) + `\n["${a}"]`) }
}
console.log(n, JSON.stringify([...seen]))
