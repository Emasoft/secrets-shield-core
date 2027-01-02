// Re-runs the minimal input of every numbered finding of four reviews on four frozen copies. Prints counts and flags only, never a value.
// Run: bun recheck-3.ts        (all cases)      bun recheck-3.ts speed   (speed only)      bun recheck-3.ts 3370   (ids that start so)
// AT=<folder with core/> adds the commit a review read as column AT, to show that a rebuilt input still finds the fault there.
// DEBUG=<id> prints the outputs of that case, each made-up value replaced by <n>.

import { ROOTS } from "./versions.ts"
const DIRS = ROOTS as { NEW: string; BEFORE: string; V050: string; V040: string }
type Ver = keyof typeof DIRS | "AT"
const dirs: Record<string, string> = { ...(process.env.AT ? { AT: process.env.AT } : {}), ...DIRS }
const VERS = Object.keys(dirs) as Ver[]
const mods: Record<string, any> = {}
for (const v of VERS) mods[v] = { ...(await import(`${dirs[v]}/core/patterns.ts`)), ...(await import(`${dirs[v]}/core/ansi.ts`)), ...(await import(`${dirs[v]}/core/pipeline.ts`)) }

type Fn = "redact" | "redactText" | "redactJsonLine" | "redactDeep" | "redactAnsi" | "redactBlocks" | "redactAll"
const ALL: Fn[] = ["redact", "redactText", "redactJsonLine", "redactDeep", "redactAnsi", "redactBlocks", "redactAll"]
const SHORT: Record<Fn, string> = { redact: "r", redactText: "rT", redactJsonLine: "rJ", redactDeep: "rD", redactAnsi: "rA", redactBlocks: "rB", redactAll: "rAll" }

function call(v: Ver, fn: Fn, input: string): string {
  const m = mods[v]
  if (typeof m[fn] !== "function") throw new Error("missing")
  if (fn === "redactDeep") return String(m.redactDeep(input).value)
  if (fn === "redactBlocks") return String(m.redactBlocks([{ type: "text", text: input }]).content[0].text)
  if (fn === "redactAll") return m.redactAll(input, []).text
  return m[fn](input).text
}

// ---------- made-up values, joined at run time ----------
let seed = 0x5eed1234
const rnd = (n: number): number => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return (((t ^ (t >>> 14)) >>> 0) % n)
}
const pick = (set: string, n: number): string => Array.from({ length: n }, () => set[rnd(set.length)]).join("")
const LOW = "abcdefghijklmnopqrstuvwxyz"
const UP = LOW.toUpperCase()
const DIG = "0123456789"
const made: string[] = []
const reg = (s: string): string => (made.push(s), s)
const mix = (n: number): string => reg(pick("acdeghjk", 1) + pick(UP, 1) + pick(DIG, 1) + pick(LOW + UP + DIG, n - 3))
const hex = (n: number): string => reg("a" + pick(DIG, 1) + pick("0123456789abcdef", n - 2))
const digits = (n: number): string => reg(pick("123456789", 1) + pick(DIG, n - 1))

const PW = "pass" + "word"
const TK = "to" + "ken"
const SK = "s" + "k-"
const APIK = "API" + "_" + "KEY"
const DBPW = "DB" + "_" + "PASS" + "WORD"
const MARK = ["[JANITOR", "-REDACTED:assignment]"].join("")
const JMARK = ["[JANITOR", "-REDACTED:jwt]"].join("")
const E = "\u001b"
const BEL = "\u0007"
const ST = E + "\\"
const J = JSON.stringify

// ---------- judging ----------
const count = (text: string, part: string): number => (part === "" ? 0 : text.split(part).length - 1)
const tryDoc = (s: string): unknown => {
  try {
    const d = JSON.parse(s)
    return d !== null && typeof d === "object" ? d : undefined
  } catch {
    return undefined
  }
}
function kept(before: string, after: string): boolean {
  const a = tryDoc(before)
  if (a === undefined) return true
  const b = tryDoc(after)
  if (b === undefined) return false
  const walk = (x: any, y: any): boolean => {
    if (typeof x === "string") return typeof y !== "string" ? true : kept(x, y)
    if (x === null || typeof x !== "object") return true
    const xs = Object.values(x)
    const ys = y !== null && typeof y === "object" ? Object.values(y) : []
    return xs.every((item, i) => walk(item, ys[i]))
  }
  return walk(a, b)
}
/** "ok", "BROKEN" or "-" when the input holds no document. */
function jsonState(input: string, out: string): string {
  if (tryDoc(input) !== undefined) return kept(input, out) ? "ok" : "BROKEN"
  const lines = input.split("\n")
  const docs = lines.map((line, i) => [line, i] as const).filter(([line]) => tryDoc(line) !== undefined)
  if (docs.length === 0) return "-"
  const outs = out.split("\n")
  return docs.every(([line, i]) => kept(line, outs[i] ?? "")) ? "ok" : "BROKEN"
}

type Case = { id: string; input: string; watch: string[]; fns: Fn[]; extra?: (out: string, again: () => string) => string }
const cases: Case[] = []
const add = (id: string, input: string, watch: string[], fns: Fn[], extra?: Case["extra"]) => cases.push({ id, input, watch, fns, extra })

// ---------- plants ----------
{
  const a = mix(14)
  add("PLANT.bare-shown", `see ${a} here`, [a], ALL)
  add("PLANT.assignment-hidden", `${APIK}=${a}`, [a], ALL)
}

// ---------- read of 3370bcfe ----------
{
  const a = mix(14), b = mix(14)
  add("3370-F1.a-curl-u", `${APIK}=${a}:${b}\ncurl -u ${a}:${b} h`, [a], ALL)
  add("3370-F1.b-curl-user", `${APIK}=${a}:${b}\ncurl --user ${a}:${b} h`, [a], ALL)
  add("3370-F1.c-quoted-trailing-colon", `${APIK}="${a}:${b}"\ncurl -u "${a}:${b}:" h`, [a], ALL)
  add("3370-F1.d-export-one-line", `export ${TK.toUpperCase()}=${a}:${b}; curl -u ${a}:${b} h`, [a], ALL)
  add("3370-F1.e-one-json-object", J({ x: `${APIK}=${a}:${b}`, y: `curl -u ${a}:${b} h` }), [a], ALL)
}
{
  const v = mix(14)
  const gh = "gh" + "p_" + mix(36), aws = "AK" + "IA" + pick(UP + DIG, 16), gl = "gl" + "pat-" + mix(20)
  add("3370-F2.a-github-in-user", `curl -u svc-${gh}:${v} h`, [v], ALL)
  add("3370-F2.b-aws-in-user", `curl -u x.${aws}:${v} h`, [v], ALL)
  add("3370-F2.c-gitlab-in-user", `curl -u ci_${gl}:${v} h`, [v], ALL)
  add("3370-F2.d-name=mark-in-user", `curl -u NAME=${MARK}:${v} h`, [v], ALL)
  add("3370-F2.e-svc-mark-in-user", `curl -u svc-${MARK}:${v} h`, [v], ALL)
}
const F3FNS: Fn[] = ["redactText", "redactDeep", "redactJsonLine", "redactAll"]
{
  const v = mix(14), w = mix(14)
  add("3370-F3.1-backslash-line-end", J({ a: `docker login -p \\\n${DBPW}=${v}`, b: v }), [v], F3FNS)
  add("3370-F3.2-stray-quote", J({ a: w, b: `sshpass -p"${PW}":"${w}` }), [w], F3FNS)
  const u = mix(14)
  add("3370-F3.3-two-json-lines", J({ a: `docker login -p \\\n${DBPW}=${u}` }) + "\n" + J({ b: u }), [u], ["redactText", "redactDeep"])
}
{
  // F3: the other line-end forms and names the review names.
  const cmds: Array<[string, string]> = [["login-p-glued", "docker login -p"], ["login-p", "docker login -p "], ["sshpass-p", "sshpass -p "]]
  const names: Array<[string, string]> = [["dbpw=", `${DBPW}=`], ["pw=", `${PW}=`], ["pw:", `${PW}:`], ["pw='", `${PW}='`]]
  for (const [cn, cmd] of cmds)
    for (const [nn, name] of names)
      for (let i = 0; i < 3; i++) {
        const v = mix(14)
        add(`3370-F3.f.${cn}.${nn}.${i}`, J({ a: `${cmd}\\\n${name}${v}`, b: v }), [v], ["redactText", "redactDeep", "redactJsonLine"])
      }
}
{
  // The six sign pairs: the value is defined in a quoted assignment and copied into a tool context.
  const signs: Array<[string, string, string]> = [["amp-quote", '&"', '&\\"'], ["semi-backslash", ";\\", ";\\\\"], ["brace-quote", '}"', '}\\"'], ["comma-quote", ',"', ',\\"'], ["bel", BEL, BEL], ["bar-colour", "|" + E + "[0m", "|" + E + "[0m"]]
  const contexts: Array<[string, (value: string) => string]> = [
    ["netrc", (x) => `machine h login u ${PW} ${x}`],
    ["config-set", (x) => `npm config set ${TK} '${x}'`],
    ["url-query", (x) => `https://h/p?${TK}=${x}`],
  ]
  for (const [name, sign, escaped] of signs)
    for (const [ctx, make] of contexts) {
      const a = mix(12), b = mix(12)
      add(`3370-F5.${name}.${ctx}`, J({ a: `${APIK}="${a}${escaped}${b}"`, b: make(a + sign + b) }), [b], ["redactText", "redactDeep", "redactBlocks", "redactJsonLine"])
    }
  const a = mix(12), b = mix(12)
  add("3370-F5.plain-bar-colour-url", `${APIK}="${a}|${E}[0m${b}"\nhttps://h/p?${TK}=${a}|${E}[0m${b}`, [b], ["redactText"])
  const c = mix(12), d = mix(12)
  add("3370-F5.z-json-in-json-amp", J({ x: J({ [PW]: `${c}&${TK}=${d}` }), y: `see ${c}&${TK}=${d} end` }), [c], ["redactJsonLine", "redactText"])
}
{
  const inner = (w: string) => J({ x: `${TK}=\\${w}` })
  const forms: Array<[string, (w: string) => string]> = [
    ["a-sshpass", (w) => `sshpass -p'${TK}='${w}"'`],
    ["b-docker", (w) => `docker login -p'${TK}='${w}"'`],
    ["c-netrc", (w) => `machine h login u ${PW} ${TK}='${w}"'`],
    ["d-sshpass-brace", (w) => `sshpass -p'${w}"}'`],
    ["e-sshpass-comma", (w) => `sshpass -p'${w}",'`],
    ["f-mysql-brace", (w) => `mysql -p'${w}"}'`],
    ["g-docker-comma", (w) => `docker login -p'${w}",'`],
  ]
  for (const [name, make] of forms) {
    const w = mix(9)
    add(`3370-F6.${name}`, J({ a: inner(w), b: make(w) }), [w], ["redactText"])
  }
  const w = mix(9)
  add("3370-F6.h-two-lines", J({ a: inner(w) }) + "\n" + J({ b: `sshpass -p'${TK}='${w}"'` }), [w], ["redactText"])
  const z = mix(9)
  add("3370-F6.i-plain-then-json-line", `sshpass -p'${z}"'\n` + inner(z), [z], ["redactText"])
}
{
  const a = mix(12), b = mix(12)
  const block1 = J({ a: `${a}!${b}://u:${b}@${E}[m${b}` }), block2 = J({ b: `${PW}=${a}!${b}` })
  // Two blocks: handled by a special run below.
  cases.push({ id: "3370-F7a-two-blocks", input: J([block1, block2]), watch: [a], fns: ["redactBlocks"] })
}
const twice = (fn: Fn, watch: string) => (out: string, again: () => string) => {
  const second = again()
  return `${second === out ? "stable" : "2nd-run-differs"},2nd-run-shown=${count(second, watch)}`
}
{
  for (const [name, glue] of [["one-backslash", "\\n"], ["two-backslashes", "\\\\n"]] as const) {
    const v = mix(12), w = mix(12)
    const input = J({ a: `${v}${glue}abcmachine h login u ${PW} ${w}` }) + "\n" + `mysql -p'${v}${glue}abc'`
    add(`3370-F7b-second-run.${name}`, input, [w], ["redactText"], twice("redactText", w))
  }
  {
    const v = mix(12), w = mix(12)
    const input = J({ a: `${v}\\nabcmachine h login u ${PW} ${w}` }) + "\n" + `mysql -p'${v}\\\\nabc'`
    add("3370-F7b-second-run.same-raw-copy", input, [w], ["redact", "redactText"], twice("redactText", w))
  }
  add("3370-F7c-link-code-behind-mark", `sshpass -p ${MARK}${E}]8;;http://h/a${ST}`, [], ["redact", "redactText"], (out, again) => `link-start-kept=${out.includes(E + "]8")},2nd=${again().includes(E + "]8")}`)
  const p = mix(12)
  add("3370-F7c2-link-code-fresh", `sshpass -p ${p}${E}]8;;http://h/a${ST}`, [p], ["redact", "redactText"], (out, again) => `link-start-kept=${out.includes(E + "]8")},2nd=${again().includes(E + "]8")}`)
  const v = mix(12)
  add("3370-F7d-copy-takes-semicolon", `docker login ${PW}:${v}; \nmachine h login u ${PW} ${v}; x`, [v], ["redact", "redactText"], (out, again) => `semicolons=${count(out, ";")}/2,2nd=${count(again(), ";")}/2`)
}
{
  const v = mix(14)
  add("3370-F8a-entry-says-strong-copy-hidden", J({ a: `docker login -p\\\n${APIK}=${v}'`, b: `see ${v}' x` }), [v], ["redactText", "redactDeep", "redactJsonLine"])
  const w = mix(14)
  add("3370-F8c-option-inside-option", J({ a: `--${PW}=\\"--${PW}="${w}`, b: w }), [w], ["redactText"])
}

// ---------- review of 0892e6fa ----------
{
  const note = (t: string) => J({ note: t })
  const LINE: Fn[] = ["redactText", "redactDeep", "redactJsonLine", "redact"]
  const b1 = (v: string, w: string) => `${JMARK} ${E}(BCookie:session=${v}${E}[J${w}`
  let v = mix(16), w = mix(16)
  add("0892-B1.a-mark-before", note(b1(v, w)), [w], LINE)
  v = mix(16); w = mix(16)
  add("0892-B1.b-mark-behind-other-line", note(`${E}(BCookie:session=${v}${E}[J${w}\nold ${JMARK}`), [w], LINE)
  v = mix(16); w = mix(16)
  add("0892-B1.c-in-second-document", J({ d: note(b1(v, w)) }), [w], ["redactText"])
  w = mix(16)
  add("0892-B1.d-mysql-links", note(`mysql -pEY${E}]8;;${BEL} --${PW} EY${E}]8;;http://h/a${ST}${w} ${JMARK}`), [w], ["redact", "redactText", "redactDeep"])
  w = mix(16)
  add("0892-B1.e-cookie-then-url", note(`${E}]8;;${BEL}Cookie:session=${w}@h/p${w} ${JMARK}`), [w], ["redact", "redactText", "redactDeep"])

  // The same two inputs written as "JSON written with \/ and \u001B", which the review names.
  const other = (t: string) => note(t).replace(/\//g, "\\/").replace(/\\u001b/g, "\\u001B")
  w = mix(16)
  add("0892-B1.d2-mysql-links-other-escapes", other(`mysql -pEY${E}]8;;${BEL} --${PW} EY${E}]8;;http://h/a${ST}${w} ${JMARK}`), [w], ["redact", "redactText", "redactDeep"])
  w = mix(16)
  add("0892-B1.e2-cookie-then-url-other-escapes", other(`${E}]8;;${BEL}Cookie:session=${w}@h/p${w} ${JMARK}`), [w], ["redact", "redactText", "redactDeep"])

  const realLink = `${E}]8;;h${BEL}`
  const textLink = "\\u001b]8;;h\\u0007"
  const b2 = (first: string, q: string, close: string, tail: (w: string) => string) => (w: string) => `${first}sshpass -p${q}x${E}]8;;http://h/a${ST}${E}[0m${tail(w)}${close}`
  const cookie = (w: string) => `Cookie:session=${w}`
  const forms: Array<[string, (w: string) => string]> = [
    ["a-real-first-link", b2(realLink, "'", "", cookie)],
    ["b-written-first-link", b2(textLink, "'", "", cookie)],
    ["c-double-quote", b2(textLink, '"', "", cookie)],
    ["d-quote-closed", b2(textLink, "'", "'", cookie)],
    ["e-cookie-space", b2(realLink, "'", "", (w) => `Cookie: session=${w}`)],
    ["f-url-password", b2(realLink, "'", "", (w) => `https://u:${w}@h`)],
  ]
  for (const [name, make] of forms) {
    const x = mix(16)
    add(`0892-B2.${name}`, note(make(x)), [x], ["redact", "redactText", "redactDeep"])
    const y = mix(16)
    add(`0892-B2.${name}.second-document`, J({ d: note(make(y)) }), [y], ["redactText"])
  }
  for (const [name, tool, end] of [["g-older-sshpass", "sshpass", `${E}[0m`], ["h-older-mysql", "mysql", `${E}[0m`], ["i-older-bel-link", "sshpass", `${E}]8;;http://h/a${BEL}`]] as const) {
    const x = mix(16)
    add(`0892-B2.${name}`, J({ d: note(`\\e[1m${tool} -p'x${end}Cookie:session=${x}`) }), [x], ["redactText"])
  }

  const b3: Array<[string, (w: string) => string]> = [
    ["a-charset", (w) => `sshpass -p'${E}(B"}Cookie:session=${w}`],
    ["b-colour", (w) => `sshpass -p'${E}[0m"}Cookie:session=${w}`],
    ["c-bel-link", (w) => `sshpass -p'${E}]8;;h${BEL}"}Cookie:session=${w}`],
    ["d-double-quote", (w) => `sshpass -p"${E}(B"}Cookie:session=${w}`],
    ["e-space-before-cookie", (w) => `sshpass -p'${E}(B"} Cookie:session=${w}`],
    ["f-object-behind-quote", (w) => `sshpass -p'${E}[0m{"a":"b"} Cookie:session=${w}`],
    ["g-no-code", (w) => `sshpass -p'"}Cookie:session=${w}`],
  ]
  for (const [name, make] of b3) {
    const x = mix(16)
    add(`0892-B3.${name}`, J({ d: note(make(x)) }), [x], ["redactJsonLine", "redactText", "redact"])
  }
}
{
  const k = () => SK + pick(LOW, 25)
  const words = ["proxy", "master", "maple", "river", "lantern", "quartz", "harbor", "meadow"]
  const p = () => SK + [words[rnd(2)], words[2 + rnd(3)], words[5 + rnd(3)], words[rnd(8)]].join("-")
  const RT: Fn[] = ["redactText"]
  let s = p(); add("0892-B4.a-copy-with-extension-words", `${APIK}=${s}\nsee ...${s}.env`, [s], RT)
  s = k(); add("0892-B4.b-copy-with-extension-random", `${APIK}=${s}\nsee ...${s}.env`, [s], RT)
  s = p(); add("0892-B4.c-copied-to", `copied to ...${s}.env`, [s], RT)
  s = p(); add("0892-B4.d-quoted", `"...${s}.prod"`, [s], RT)
  s = p(); add("0892-B4.e-option", `--api-key ...${s}.prod`, [s], RT)
  s = p(); add("0892-B4.f-using-key", `Using key \u2026${s}.local`, [s], RT)
  s = p(); const tail = mix(17); add("0892-B4.g-mixed-tail", `...${s}.${tail}`, [s, tail], RT)
  s = k(); add("0892-B4.h-then-rotated", `old key was ...${s}.then rotated`, [s], RT)

  const codes: Array<[string, string]> = [["title", `${E}]0;tt${BEL}`], ["written-link", "\\u001b]8;;http://h\\u0007"], ["real-link-bel", `${E}]8;;http://h${BEL}`], ["real-link-st", `${E}]8;;http://h${ST}`]]
  const tools: Array<[string, (v: string, c: string) => string]> = [["sshpass", (v, c) => `sshpass -p${v}${c} ssh h`], ["curl", (v, c) => `curl -u me:${v}${c} h`], ["mysql", (v, c) => `mysql -p${v}${c} db`]]
  const flags = (out: string) => `ESC=${out.includes(E)},]0=${out.includes("]0;")},]8=${out.includes("]8")},;;http=${out.includes(";;http")}`
  for (const [tool, make] of tools)
    for (const [name, code] of codes) {
      const v = mix(14)
      add(`0892-F1.${tool}.${name}`, make(v, code), [v], ["redact", "redactText", "redactDeep", "redactJsonLine"], flags)
    }
  for (const [name, code] of codes) {
    const v = mix(14)
    const input = `sshpass -p"${v}${code}" ssh h`
    add(`0892-F2.quoted.${name}`, input, [v], ["redactAnsi"], (out) => `code-unchanged=${out.includes(code)}`)
    const u = mix(14)
    add(`0892-F2.unquoted.${name}`, `sshpass -p${u}${code} ssh h`, [u], ["redactAnsi"], (out) => `code-unchanged=${out.includes(code)}`)
  }
  {
    const v = mix(14)
    add("0892-F2.json-line", J({ a: `sshpass -p${v}${E}]8;;http://h${BEL} ssh h` }), [v], ["redactAnsi"], flags)
  }
  const name = SK + "list-carried-over-from-the-last.md"
  add("0892-F4.file-name-at-line-start", J({ o: "a\n..." + name }), [name.slice(0, -3)], ["redactText", "redactJsonLine", "redact"])
}

// ---------- read of 4345d9ff ----------
{
  const FNS: Fn[] = ["redact", "redactText", "redactBlocks", "redactAnsi", "redactDeep", "redactJsonLine"]
  const words = ["alpha", "bravo", "delta", "omega", "sigma", "kappa"]
  const shapes: Array<[string, () => string]> = [
    ["nine-with-digits", () => mix(9)],
    ["slug", () => [0, 1, 2, 3].map(() => words[rnd(words.length)] + pick(LOW, 3)).join("-")],
    ["letters18", () => pick(LOW, 18)],
    ["dotted", () => pick(LOW, 8) + "." + pick(LOW, 8)],
  ]
  for (const [name, make] of shapes) {
    let w = make()
    add(`4345-1.${name}.pretty-list`, `[\n  "${DBPW}=${w}",\n  "run --db ${w}"\n]`, [w], FNS)
    w = make()
    add(`4345-1.${name}.copy-alone-item`, `[\n  "${DBPW}=${w}",\n  "${w}"\n]`, [w], FNS)
    w = make()
    add(`4345-1.${name}.single-quotes`, `[\n  '${"sec" + "ret"}: ${w}',\n  'run --db ${w}'\n]`, [w], FNS)
    w = make()
    add(`4345-1.${name}.copy-before`, `[\n  "run --db ${w}",\n  "${DBPW}=${w}"\n]`, [w], FNS)
  }
  const tails: Array<[string, string, string]> = [["curl-b", "curl ", "-b session="], ["curl-u", "curl ", "-u me:"], ["mysql-p", "mysql ", "-p"], ["docker-p", "docker login ", "-p"], ["openssl-k", "openssl enc ", "-k "]]
  for (const [name, cmd, opt] of tails)
    for (const [qn, q] of [["dq", '"'], ["sq", "'"]] as const)
      for (const [cn, comma] of [["comma", ","], ["nocomma", ""]] as const) {
        const m = mix(18), h = hex(32)
        add(`4345-2.${name}.${qn}.${cn}`, `${cmd} \\\n${q}${APIK}=${m}${q}${comma}\n${q} ${opt}${h}${q}`, [h], ["redact"])
      }
  const m = mix(18), h1 = hex(32), h2 = hex(32)
  // As the review writes it (the third line has no closing quote), each hex counted on its own, and a form with the quote closed.
  const third = `curl -H "\n  "${APIK}=${m}" # ${TK}="${h1}\n" -b session=${h2}`
  add("4345-2.curl-H-comment.token-hex", third, [h1], ["redact"])
  add("4345-2.curl-H-comment.cookie-hex", third, [h2], ["redact"])
  add("4345-2.curl-H-closed.token-hex", third + `"`, [h1], ["redact"])
  add("4345-2.curl-H-closed.cookie-hex", third + `"`, [h2], ["redact"])

  const h3 = hex(32)
  add("4345-2.token-in-comment-alone", `x "y" # ${TK}="${h3}\n" z`, [h3], ["redact", "redactText"])
  const C: Fn[] = ["redact", "redactText", "redactBlocks", "redactAnsi", "redactJsonLine"]
  for (const [bn, blank] of [["noblank", ""], ["blank", " "]] as const) {
    let n = digits(11)
    add(`4345-3.object.${bn}`, `{"Cookie: session=":${blank}${n},"x":1}`, [n], C)
    n = digits(11)
    add(`4345-3.list.${bn}`, `["Cookie: ${PW}=",${blank}${n},"x"]`, [n], C)
  }

  {
    let all = ""
    for (let c = 0xe000; c <= 0xffff; c++) all += String.fromCharCode(c)
    const gh = "gh" + "p_" + mix(36)
    const cut = gh.slice(0, 20) + "\uffff" + gh.slice(20)
    const input = `${all}\nx \\u001b[0m y\n${cut}`
    add("4345-4.all-private-use", input, [gh], ["redact", "redactJsonLine", "redactBlocks"], (out, again) => `len-delta=${out.length - input.length},FFFF-left=${count(out, "\uffff")},2nd-run-differs=${again() !== out},stars-or-marks=${out.includes("REDACTED")}`)
  }
  {
    const x = mix(18), h = hex(32)
    const input = `"${PW}=${x}\\u001b[31m"\n${h}`
    add("4345-5.value-shown", input, [x], ["redactAnsi", "redact"])
    add("4345-5.bare-hex-shown", input, [h], ["redactAnsi", "redact"])
  }
  {
    const n = digits(11)
    add("4345-6.older-throw-doc", `{"":"",\n"${PW}":${n}\n}`, [n], ["redactJsonLine", "redact", "redactText"])
    const k = digits(11)
    add("4345-6.api-doc-empty-cookie", `["Cookie: session=",${k}]`, [k], ["redactJsonLine", "redact", "redactText"])
  }
}

// ---------- second look at 524215f1 ----------
{
  const RT: Fn[] = ["redact", "redactText"]
  for (const [name, head] of [["a-sshpass", `sshpass -p ${DBPW}=`], ["b-docker", `docker login -p ${PW}=`], ["c-sshpass-semicolon", `sshpass -p x;${PW}=`]] as const) {
    let n = digits(8)
    add(`5242-S1.${name}`, `["${head}",${n},"y"]`, [n], RT)
    n = digits(8)
    add(`5242-S1.${name}.nested`, J({ d: `["${head}",${n},"y"]` }), [n], RT)
  }
  const num = () => "-0." + digits(16)
  let n = num(); add("5242-S2.a-member", `{"command":"sshpass -p ${DBPW}=${n}","lat":${n}}`, [n], RT)
  n = num(); add("5242-S2.b-list", `["sshpass -p ${DBPW}=",${n},"y",{"lat":${n}}]`, [n], RT)
  n = num(); add("5242-S2.c-echo", `{"command":"echo ${DBPW}=${n}","lat":${n}}`, [n], RT)
  n = num(); add("5242-S2.d-bare-number", `{"command":"sshpass -p ${n}","lat":${n}}`, [n], RT)
}

// ---------- what the runs above turned up beside the review text ----------
{
  const m = mix(12), n2 = mix(12)
  add("3370-F5.rJ-netrc-copy", J({ a: `${APIK}="${m}&\\"${n2}"`, b: `machine h login u ${PW} ${m}&"${n2}` }), [n2], ["redactJsonLine"])
  let n = digits(11)
  add("4345-3.list-with-blank", `["${PW}=", ${n}, "x"]`, [n], ["redact", "redactText", "redactJsonLine"])
  n = digits(11)
  add("API.md-empty-cookie-sentence", `["Cookie: session=",7]`, [], ["redact", "redactText", "redactJsonLine"])
  // Controls for the statements of the report.
  const x = mix(12), y = mix(12)
  add("3370-F5.rJ-netrc-alone", J({ b: `machine h login u ${PW} ${x}&"${y}` }), [y], ["redactJsonLine", "redactText", "redactDeep"])
  const z = mix(12)
  add("3370-F7d.without-netrc-line", `docker login ${PW}:${z}; x`, [z], ["redact"], (out) => `semicolons=${count(out, ";")}/1`)
  const long = digits(16)
  add("4345-3.list-with-blank-16-digits", `["${PW}=", ${long}, "x"]`, [long], ["redact"])
  add("4345-3.list-no-blank-16-digits", `["${PW}=",${long},"x"]`, [long], ["redact"])
  const h = hex(32)
  add("4345-2.token-in-comment-no-line-end", `x "y" # ${TK}="${h}" z`, [h], ["redact", "redactText"])
}

// ---------- run ----------
const filter = process.argv[2] ?? ""
const masked = (text: string): string => made.reduce((s, v, i) => s.split(v).join(`<${i % 100}>`), text).replace(/=/g, "%").replace(/:/g, "~")
if (process.env.DEBUG) {
  for (const c of cases) {
    if (c.id !== process.env.DEBUG) continue
    console.log("IN", masked(J(c.input)))
    for (const v of VERS) for (const fn of c.fns) console.log(v, SHORT[fn], masked(J(call(v, fn, c.input))))
  }
  process.exit(0)
}

function one(c: Case, v: Ver): string {
  const groups = new Map<string, string[]>()
  for (const fn of c.fns) {
    let res: string
    try {
      if (c.id === "3370-F7a-two-blocks") {
        const blocks = (JSON.parse(c.input) as string[]).map((text) => ({ type: "text", text }))
        const out = mods[v].redactBlocks(blocks).content.map((b: any) => b.text)
        const joined = out.join("\n")
        res = `${count(joined, c.watch[0]!)}/${count((JSON.parse(c.input) as string[]).join("\n"), c.watch[0]!)} ${jsonState((JSON.parse(c.input) as string[]).join("\n"), joined)}`
      } else {
        const out = call(v, fn, c.input)
        const shown = c.watch.reduce((s, w) => s + count(out, w), 0)
        const total = c.watch.reduce((s, w) => s + count(c.input, w), 0)
        res = `${shown}/${total} ${jsonState(c.input, out)}`
        if (c.extra) res += ` {${c.extra(out, () => call(v, fn, out))}}`
      }
    } catch (error) {
      const m = String((error as Error).message)
      res = m === "missing" ? "no-function" : `THROW(${m.slice(0, 40).replace(/[^A-Za-z ]/g, "")})`
    }
    groups.set(res, [...(groups.get(res) ?? []), SHORT[fn]])
  }
  if (groups.size === 1) return [...groups.keys()][0]!
  return [...groups].map(([res, fns]) => `${fns.join("+")}:${res}`).join("; ")
}

if (filter !== "speed") {
  // plant for the document check: a broken inner document and a broken pretty list must be seen
  const good = J({ d: J({ a: 1 }) })
  console.log(`PLANT.json-check broken-inner=${jsonState(good, J({ d: '{"a":' }))} same=${jsonState(good, good)} broken-list=${jsonState('[\n "a"\n]', '[\n "a\n]')} broken-line=${jsonState('x\n{"a":1}', 'x\n{"a":')}`)
  for (const c of cases) {
    if (!c.id.startsWith(filter) && !c.id.startsWith("PLANT")) continue
    console.log(`${c.id} [${c.fns.map((f) => SHORT[f]).join(",")}] | ${VERS.map((v) => `${v} ${one(c, v)}`).join(" | ")}`)
  }
}

if (filter === "" || filter === "speed") {
  // 3370-F4: a value that repeats itself, then a long copy. CPU time of redactText, median of 3 runs. AT only at the two small sizes.
  const p = "a" + pick(UP, 1) + pick(DIG, 1) + pick(LOW, 1)
  const make = (k: number) => `${APIK}=${p.repeat(k)}\nsee ${p.repeat(2 * k)} end`
  const start = Date.now()
  for (const v of VERS) {
    const cells: string[] = []
    for (const k of v === "AT" ? [10000, 20000] : [10000, 20000, 40000, 80000]) {
      if (Date.now() - start > 35000) { cells.push("not-run"); continue }
      const input = make(k)
      const times: number[] = []
      let out = ""
      for (let i = 0; i < 3; i++) {
        const before = process.cpuUsage()
        out = mods[v].redactText(input).text
        const used = process.cpuUsage(before)
        times.push(Math.round((used.user + used.system) / 1000))
      }
      cells.push(`${Math.round(input.length / 1000)}kB=${times.sort((x, y) => x - y)[1]}ms,out=${out.length}`)
    }
    console.log(`3370-F4.periodic ${v} ${cells.join(" ")}`)
  }
}
