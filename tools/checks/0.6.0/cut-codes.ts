// OLD=<folder of an older version> bun cut-codes.ts made <seed> <seconds> : redactAnsi of this checkout against the older one on made-up terminal texts with cut codes (card 4W9L14BF, item 29).
// OLD=<folder> bun cut-codes.ts files <list of paths> <shard> <shards> <seconds> : the same on real files; the strings of a .jsonl are decoded first. Prints counts and kinds, never a text.
// Counted: texts where a character that the old version masks shows again (must be 0), where a byte of an escape sequence changed (0), where a secret shows, and where more is masked.
// PLANT=1 shows one masked character again in every 1,000th text that has one, to see that the first count finds it.
import { readFileSync } from 'node:fs'

const now = await import('../../../core/index.ts')
const old = await import(`${process.env.OLD}/core/index.ts`)
const j = (...p: string[]) => p.join('')
const ESC = '\x1b'
const SEQUENCE = /(?:\x1b\[|\x9b)[0-?]*[ -/]*[@-~]|\x1b[\]PX^_][^\x07\x1b\x9c\r\n]*(?:\x07|\x9c|\x1b\\)|\x1b[ -/]*[0-~]|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g
const count: Record<string, number> = {}
const add = (name: string, n = 1) => { count[name] = (count[name] ?? 0) + n }
const kinds: Record<string, number> = {}
let masked = 0

/** One text through both versions. Only texts whose characters all take one column keep their length, so others are compared by the number of stars. */
function compare(text: string, secrets: string[]): void {
  add('texts')
  const a = old.redactAnsi(text)
  const b = now.redactAnsi(text)
  const first = [...a.text].findIndex((c, i) => c !== text[i])
  if (process.env.PLANT && first >= 0 && a.text.length === text.length && ++masked % 1000 === 0) {
    add('planted')
    b.text = b.text.slice(0, first) + text[first] + b.text.slice(first + 1)
  }
  if (a.text === b.text) add('same')
  if (a.text.length === text.length && b.text.length === text.length) {
    let back = false
    let more = 0
    for (let i = 0; i < text.length; i++) {
      if (a.text[i] !== text[i] && b.text[i] === text[i]) back = true
      if (a.text[i] === text[i] && b.text[i] !== text[i]) more++
    }
    if (back) add('SHOWS AGAIN')
    if (more > 0) { add('texts with more masked'); add('characters more', more) }
    for (const m of text.matchAll(SEQUENCE)) if (b.text.slice(m.index, m.index + m[0].length) !== m[0]) { add('SEQUENCE CHANGED'); break }
  } else {
    add('other length')
    const stars = (s: string) => s.split('*').length
    if (stars(b.text) < stars(a.text)) add('FEWER STARS')
    if (stars(b.text) > stars(a.text)) add('texts with more masked')
  }
  if (b.hits['ansi-unlocated'] && !a.hits['ansi-unlocated']) add('whole text masked, before not')
  for (const k of Object.keys(a.hits)) if ((b.hits[k] ?? 0) < a.hits[k]) add('FEWER HITS')
  for (const k of Object.keys(b.hits)) if (b.hits[k] > (a.hits[k] ?? 0)) kinds[k] = (kinds[k] ?? 0) + b.hits[k] - (a.hits[k] ?? 0)
  for (const s of secrets) {
    if (a.text.includes(s)) add('a secret shows, old')
    if (b.text.includes(s)) add('a secret shows, new')
  }
}

if (process.argv[2] === 'made') {
  let state = Number(process.argv[3]) * 7919 + 1
  const r = (n: number) => ((state = (state * 48271) % 2147483647) >> 4) % n
  const of = <T>(list: T[]): T => list[r(list.length)]!
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  const rnd = (n: number, from = A) => Array.from({ length: n }, () => from[r(from.length)]).join('')
  const PK = j('PRIV', 'ATE KEY-----')
  const secrets: Array<() => [string, string]> = [
    () => { const v = rnd(36); return [j('gh', 'p_', v), v.slice(4)] },
    () => { const v = rnd(40); return [j('s', 'k-', v), v.slice(4)] },
    () => { const v = rnd(16, 'ABCDEFGHJKLMNPQRSTUVWXYZ234567'); return [j('AK', 'IA', v), v.slice(4)] },
    () => { const v = rnd(36); return [j('np', 'm_', v), v.slice(4)] },
    () => { const v = rnd(14); return [j(of(['pass', 'PASS', 'db_pass']), 'word', of(['=', ': ', ' = '])).replace('PASSword', 'PASSWORD') + v, v] },
    () => { const v = rnd(14); return [j(' --pass', 'word ', v), v] },
    () => { const v = rnd(14); return [j('{"pass', 'word": "', v, '"}'), v] },
    () => { const v = rnd(14); return [j('https://joe:', v, '@example.com/x'), v] },
    () => { const v = rnd(60); return [j('-----BEGIN ', of(['', 'RSA ', 'OPENSSH ']), PK, '\n', v, '\n', rnd(64), '\n-----END ', PK, '\n'), v] },
  ]
  const cut = () => of([ESC, ESC + '[', '\x9b']) + of(['', '', '0', '1', '31', '1;31', '38;5;196', '?25', '?', '0 ', ' ', '2', '10;5', '>4'])
  const whole = () => of([ESC + '[', '\x9b']) + of(['0m', '1;31m', 'm', 'K', '2K', 'H', '5;10H', '2A', '3B', '4C', '20G', 'G', '?25l', '?25h', '2J', '1;24r', '0 q', '!p', 's', 'u', '5d'])
  const word = () => of(['menu ', 'the file ', 'ok\n', 'done. ', '| ', ' |\n', 'reset was sent ', 'Apple ', 'src/main.ts:12 ', 'B', '─────', ' ', '\n', '\t', 'progress 42%\r', ESC + '(0qqq' + ESC + '(B', ESC + '7', ESC + '8', ESC + ']0;title\x07'])
  const until = performance.now() + Number(process.argv[4]) * 1000
  while (performance.now() < until) {
    let text = ''
    const inside: string[] = []
    for (let i = 1 + r(6); i > 0; i--) {
      const what = r(10)
      if (what < 4) {
        let [s, v] = of(secrets)()
        // Some with a whole code between the name and the value, where a menu puts a cursor move.
        if (r(4) === 0) s = s.replace(v, whole() + v)
        text += (r(3) > 0 ? cut() : r(2) ? whole() : '') + s
        inside.push(v)
      } else text += what < 7 ? word() : what < 9 ? whole() : cut()
      if (r(3) === 0) text += of([' ', '\n', whole()])
    }
    compare(text, inside)
  }
} else {
  const [list, shard, shards, seconds] = [process.argv[3]!, Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6])]
  const until = performance.now() + seconds * 1000
  const seen = new Set<string>()
  const strings = function* (value: unknown): Generator<string> {
    if (typeof value === 'string') yield value
    else if (value !== null && typeof value === 'object') for (const each of Object.values(value)) yield* strings(each)
  }
  const files = readFileSync(list, 'utf8').split('\n').filter((f, i) => f !== '' && i % shards === shard)
  for (const file of files) {
    if (performance.now() > until) { add('files left out by the time limit'); continue }
    let text = ''
    try { text = readFileSync(file, 'utf8') } catch { add('files not read'); continue }
    add('files')
    const texts: string[] = []
    if (file.endsWith('.jsonl')) for (const line of text.split('\n')) { if (line.includes('u001b') || line.includes('u009b')) try { texts.push(...strings(JSON.parse(line))) } catch { add('lines that are no JSON') } }
    else texts.push(text)
    for (const t of texts) {
      if (!/[\x1b\x9b]/.test(t) || seen.has(t)) continue
      if (performance.now() > until) { add('texts left out by the time limit'); continue }
      seen.add(t)
      add('characters', t.length)
      const before = count['texts with more masked'] ?? 0
      compare(t, [])
      if ((count['texts with more masked'] ?? 0) > before) add('in ' + file.replace(/^.*\//, '').replace(/[0-9a-f-]{20,}/g, '<id>'))
    }
  }
}
console.log(JSON.stringify(count) + '\n' + JSON.stringify(kinds))
