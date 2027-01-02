import { NEW, OLD, V040, NOA, rng, tools, strings, shows, tmpl, eq, HERE } from './lib'
const seed = Number(process.argv[2]), end = Date.now() + 50000
const r = rng(seed), { pick, int, secret } = tools(r)
const E = '\x1b', M = '[JANITOR-REDACTED:assignment]'
const NAMES = ['password', 'pass', 'pwd', 'passwd', 'token', 'api_key', 'x-api-key', 'secret', 'credentials', 'Authorization', 'Proxy-Authorization', 'cookie', 'Set-Cookie', 'Cookie', 'session', 'sessionId', 'redis.cookie', '_gitlab_session', 'auth', 'auth_log', 'keys', 'author', 'compass', 'tokenizer', 'message', 'content', 'stdout', 'user', '__proto__', 'constructor', 'password=', 'export TOKEN: "', 'export TOKEN=', "it's token='", 'my password', 'a.b.token', 'token.json', 'storage_key', 'accountKey', 'SSHPASS', 'REDISCLI_AUTH', 'PGPASSWORD', 'nextPageToken', 'token_type', 'Jwt:ClientSecret', '"password"', 'password\\', 'pass\nword', 'key: {', 'credentials.json', '0', '']
const templates: Array<() => string> = [
  () => S(), () => S() + '"', () => '"' + S(), () => "'" + S() + "'", () => S() + '\\', () => S() + "\n" + S(), () => `${E}[31m${S()}${E}[0m`, () => { const s = S(); return s.slice(0, 5) + `${E}[1m` + s.slice(5) },
  () => `session=${S()}; theme=x1; token=${S()}`, () => `a=${S()}`, () => `Basic ${S()}`, () => `Bearer ${S()}`, () => `Bearer "${S()}"`, () => `${pick(['password', 'token', 'api_key', 'user'])}=${S()}`, () => `x ${pick(['password', 'token'])}: "${S()}" y`,
  () => JSON.stringify({ [pick(['a', 'password', 'cmd', 'token'])]: inner(), n: 1 }), () => JSON.stringify([inner(), inner()]), () => JSON.stringify({ a: inner() }) + '\n' + JSON.stringify({ b: inner() }), () => 'log\n' + JSON.stringify({ a: inner(), password: S() }), () => JSON.stringify({ d: JSON.stringify({ a: inner(), token: S() }) }),
  () => JSON.stringify({ a: inner(), password: S() }, null, 2),
  () => `curl -u me:${S()} https:\/\/h.example`, () => `mysql -u root -p${S()} db`, () => `sshpass -p ${S()} ssh h`, () => `sshpass -p "${S()}" ssh h; T\x4fKEN=${S()}`, () => `postgres:\/\/u:${S()}@db.example/x`, () => `https:\/\/h.example/?t\x6fken=${S()}&a=1`, () => `Server=h;Passw\x6frd=${S()};X=1`,
  () => M + S(), () => S() + M, () => `${M} ${S()}`, () => `token=${M}-${S()}`, () => 'word', () => 'v1.2.3', () => '  ' + S() + ' ', () => `<b>password=${S()}</b>`, () => `docker login -p ${S()}`, () => `export A="${S()}" \\\n TOKEN='${S()}'`, () => `password = env.P || "${S()}"`, () => `machine h login me password ${S()}`, () => `${S()} and ${S()}`,
]
const inner = () => pick([() => S(), () => `x\ttoken=${S()}`, () => `x\npassword: ${S()}`, () => `export TOKEN="${S()}"`, () => `a\\npassword=${S()}`, () => `curl -b "session=${S()}" h`, () => 'word', () => `${E}[1mtoken=${S()}${E}[0m`, () => `Bearer "${S()}"`, () => `--password "${S()}"`])()
let used: string[] = []
const S = () => { if (used.length && r() < 0.35) { const u = pick(used); return u } const s = secret(); used.push(s); return s }
const val = (d: number): any => { const x = r(); if (d < 3 && x < 0.12) return obj(d + 1); if (d < 3 && x < 0.24) return Array.from({ length: 1 + int(3) }, () => val(d + 1)); if (x < 0.28) return pick([1, null, true, 123456789]); return pick(templates)() }
const obj = (d: number): any => Object.fromEntries(Array.from({ length: 1 + int(d ? 2 : 3) }, () => [pick(NAMES), val(d)]))
const shapeOf = (v: any): any => typeof v === 'string' ? 's' : Array.isArray(v) ? v.map(shapeOf) : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => [k, shapeOf(x)]) : v
const vis = (v: any, s: string) => Math.max(0, ...strings(v).map(t => shows(t, s)))
const found: Record<string, any[]> = {}, count: Record<string, number> = {}
const add = (k: string, x: any) => { count[k] = (count[k] ?? 0) + 1; const l = (found[k] ??= []); l.push(x); l.sort((a, b) => JSON.stringify(a).length - JSON.stringify(b).length); l.length = Math.min(l.length, 12) }
let n = 0, hid = 0
while (Date.now() < end) {
  used = []; n++
  const doc = obj(0), src = JSON.stringify(doc)
  let a: any, o: any, v: any
  try { a = NEW.redactDeep(doc) } catch (e) { add('throw', tmpl(src, used)); continue }
  o = OLD.redactDeep(doc); v = V040.redactDeep(doc)
  if (JSON.stringify(doc) !== src) add('mutated', tmpl(src, used))
  const T = (x: any) => tmpl(JSON.stringify(x), used)
  for (const [i, s] of used.entries()) {
    const [x, y, z] = [vis(a.value, s), vis(o.value, s), vis(v.value, s)]
    if (x < y) hid++
    if (x > y) add(`leak(new${x},old${y},v040:${z}) noA=${vis(NOA.redactDeep(doc).value, s)}`, { i, in: T(doc), new: T(a.value), old: T(o.value) })
  }
  if (!eq(shapeOf(a.value), shapeOf(doc))) add('shape', T(doc))
  const nh = NEW.countOf(a.hits), oh = OLD.countOf(o.hits), same = eq(a.value, doc)
  if (nh === 0 && a.value !== doc) add('no-hit-other-object', T(doc))
  if (same && nh > 0) add(`hits-but-nothing-changed old=${oh}`, T(doc))
  if (!same && nh === 0) add('changed-without-hits', T(doc))
  const a2 = NEW.redactDeep(a.value), o2 = OLD.redactDeep(o.value)
  if (!eq(a2.value, a.value) && eq(o2.value, o.value)) add('second-run-unstable, noA stable=' + (() => { const q = NOA.redactDeep(doc).value; return eq(NOA.redactDeep(q).value, q) })(), { in: T(doc), one: T(a.value), two: T(a2.value) })
  else if (NEW.countOf(a2.hits) > 0 && OLD.countOf(o2.hits) === 0 && eq(a2.value, a.value)) add('second-run-hits', T(doc))
  try {
    const l = JSON.parse(NEW.redactJsonLine(src).text)
    for (const s of used) { const p = vis(l, s), q = vis(a.value, s); if (p < q) add(`jsonLine-hides-deep-shows(old deep ${vis(o.value, s)})`, { in: T(doc), deep: T(a.value), line: T(l) }) }
  } catch (e) { add('jsonline-throws old:' + (() => { try { OLD.redactJsonLine(src); return 'ok' } catch { return 'throws' } })(), T(doc)) }
}
await Bun.write(`${HERE}/fuzzA-${seed}.json`, JSON.stringify({ seed, n, hid, count, found }, null, 1))
console.log(seed, n, 'moreHidden', hid, count)
