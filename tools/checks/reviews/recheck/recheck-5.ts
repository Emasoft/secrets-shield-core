// Re-runs every numbered finding of four reviews on NEW, BEFORE, V050 and V040.
// bun recheck-5.ts A|B|C|D|SPEED|PLANT   (one group per run, each under 50 s)
// Cell: name=shown/in-input, json! = a JSON line no longer parses, inner! = a document in a string no longer parses, members! = fewer members,
// lost:[..] = harmless text gone, rerun! = a second run changes the result, ok = none of these. All values are made at run time; none is printed.
import { plugin } from "bun"

import { ROOTS as FOUR } from "./versions.ts"
const ROOTS: Record<string, string> = { ...FOUR }
// RECHECK_AT=<commit> adds the commit that a review read (a folder of that name under VERSIONS), to prove that an input shows the fault there
const AT = process.env.RECHECK_AT
if (AT !== undefined) ROOTS.AT = `${process.env.VERSIONS}/${AT}`
const NAMES = Object.keys(ROOTS)
// hideBoth is not exported: the export is added in memory, no file is written. V040 has no such function.
plugin({
  name: "export-hideBoth",
  setup(build) {
    build.onLoad({ filter: /\/core\/patterns\.ts$/ }, async (args) => ({ contents: await Bun.file(args.path).text().then(code => code + (code.includes("function hideBoth(") ? "\nexport { hideBoth }\n" : "")), loader: "ts" }))
  },
})
const M: Record<string, any> = {}
for (const name of NAMES) M[name] = { p: await import(`${ROOTS[name]}/core/patterns.ts`), a: await import(`${ROOTS[name]}/core/ansi.ts`), l: await import(`${ROOTS[name]}/core/pipeline.ts`) }

const START = Date.now()
const LOW = "abcdefghijkmnpqrstuvwxyz"
const UP = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const DIG = "23456789"
const pick = (set: string) => set[Math.floor(Math.random() * set.length)]!
// digit first, then all three classes, no signs
const val = (n = 19) => {
  let s = pick(DIG) + pick(UP) + pick(LOW)
  while (s.length < n) s += pick(LOW + UP + DIG)
  return s
}
const num = (n: number) => {
  let s = pick(DIG)
  while (s.length < n) s += pick("0123456789")
  return s
}
const ESC = "\x1b"
const BEL = "\x07"
const PW = "pass" + "word"
const NAME = "DB_" + "PASS" + "WORD"
const TK = "to" + "ken"
const TKU = "TO" + "KEN"
const KEY = "API_" + "KEY"
const MARK = "[JANITOR-" + "REDACTED:assignment]"
const J = JSON.stringify

type Fn = "redact" | "redactText" | "redactJsonLine" | "redactDeep" | "redactBlocks" | "redactAll" | "redactAnsi"
function run(version: string, fn: Fn, input: string): string {
  const m = M[version]
  if (fn === "redactAll") return m.l.redactAll(input, []).text
  if (fn === "redactAnsi") return m.a.redactAnsi(input).text
  if (fn === "redactBlocks") return m.p.redactBlocks([{ type: "text", text: input }]).content[0].text
  if (fn === "redactDeep") {
    const doc = parse(input)
    const out = m.p.redactDeep(doc === undefined ? input : doc).value
    return typeof out === "string" ? out : J(out)
  }
  return m.p[fn](input).text
}
function parse(s: string): any {
  if (!/^\s*[[{]/.test(s)) return undefined
  try {
    return JSON.parse(s)
  } catch {
    return undefined
  }
}
const leaves = (v: any): number => (v !== null && typeof v === "object" ? Object.values(v).reduce((n: number, each) => n + leaves(each), 0) : 1)
function walk(before: any, after: any, flags: Set<string>): void {
  if (typeof before === "string") {
    const inner = parse(before)
    if (inner === undefined) return
    const now = typeof after === "string" ? parse(after) : undefined
    if (now === undefined) flags.add("inner!")
    else {
      if (leaves(now) < leaves(inner)) flags.add("members!")
      walk(inner, now, flags)
    }
  } else if (before !== null && typeof before === "object") {
    if (after === null || typeof after !== "object") return void flags.add("members!")
    if (Object.keys(after).length < Object.keys(before).length) flags.add("members!")
    const now = Object.values(after)
    Object.values(before).forEach((each, i) => walk(each, now[i], flags))
  }
}
function jsonFlags(input: string, output: string, flags: Set<string>): void {
  const [ins, outs] = [input.split("\n"), output.split("\n")]
  ins.forEach((line, i) => {
    const doc = parse(line)
    if (doc === undefined) return
    const now = parse(outs[i] ?? "")
    if (now === undefined) flags.add("json!")
    else walk(doc, now, flags)
  })
}
const times = (text: string, s: string) => text.split(s).length - 1

type Opts = { keep?: string[]; rerun?: boolean; reps?: number; extra?: (out: string) => string[] }
type Made = { input: string; secrets: Record<string, string> }
const out: string[] = []
function show(id: string, fn: string, cells: Record<string, string>) {
  const all = new Set(Object.values(cells))
  out.push(`${id} | ${fn} | ` + (all.size === 1 && Object.keys(cells).length === NAMES.length ? `ALL: ${[...all][0]}` : Object.entries(cells).map(([k, v]) => `${k}: ${v}`).join(" || ")))
}
function check(id: string, fns: Fn[], make: () => Made, o: Opts = {}) {
  const reps = o.reps ?? 1
  const made = Array.from({ length: reps }, make)
  for (const fn of fns) {
    if (Date.now() - START > 44000) return void out.push(`${id} | ${fn} | NOT RUN (deadline)`)
    const cells: Record<string, string> = {}
    for (const version of NAMES) {
      const shown: Record<string, number> = {}
      const total: Record<string, number> = {}
      const flagged: Record<string, number> = {}
      let threw = ""
      for (const { input, secrets } of made) {
        const flags = new Set<string>()
        let result: string
        try {
          result = run(version, fn, input)
        } catch (e) {
          threw = "THREW " + (e as Error).message.slice(0, 60)
          continue
        }
        const doc = fn === "redactDeep" ? parse(input) : undefined
        if (doc !== undefined) {
          const now = parse(result)
          if (now !== undefined) walk(doc, now, flags)
        } else jsonFlags(input, result, flags)
        for (const [k, s] of Object.entries(secrets)) {
          // redactDeep writes the object again: both sides are counted in the same writing
          const base = fn === "redactDeep" && parse(input) !== undefined ? J(parse(input)) : input
          shown[k] = (shown[k] ?? 0) + times(result, s)
          total[k] = (total[k] ?? 0) + times(base, s)
        }
        for (const k of o.keep ?? []) if (!result.includes(k)) flags.add(`lost:[${k}]`)
        if (o.rerun && run(version, fn, result) !== result) flags.add("rerun!")
        for (const f of o.extra?.(result) ?? []) flags.add(f)
        for (const f of flags) flagged[f] = (flagged[f] ?? 0) + 1
      }
      const cell = [...Object.keys(shown).map((k) => `${k}=${shown[k]}/${total[k]}`), ...Object.entries(flagged).map(([f, n]) => (reps > 1 ? `${f}x${n}` : f)), threw].filter(Boolean)
      cells[version] = cell.join(" ") || "ok"
    }
    show(id, fn, cells)
  }
}
const ALL6: Fn[] = ["redact", "redactText", "redactJsonLine", "redactDeep", "redactBlocks", "redactAll"]
const T: Fn[] = ["redactText"]
const group = process.argv[2]

if (group === "PLANT") {
  // a planted leak, a planted broken line, a planted broken inner document and a planted lost word must each show
  const real = M.NEW.p.redactText
  const v = val()
  const input = J({ a: `${TKU}=${v}`, b: J({ q: "word" }) })
  const plants: Record<string, (s: string) => string> = { none: (s) => s, leak: (s) => s.replace("word", "word " + v), line: (s) => s.slice(0, -1), inner: (s) => s.replace('word\\"}', "word"), lost: (s) => s.replace("word", "w") }
  for (const [name, bend] of Object.entries(plants)) {
    M.NEW.p = { ...M.NEW.p, redactText: (t: string) => ({ text: bend(real(t).text) }) }
    check("plant-" + name, T, () => ({ input, secrets: { v } }), { keep: ["word"] })
  }
  out.push("distinct redact functions: " + new Set(NAMES.map((n) => M[n].p.redact)).size)
}

if (group === "A") {
  const c = () => val(8) + ":" + val(8)
  const curl = (first: (x: string) => string) => () => {
    const v = c()
    return { input: first(v), secrets: { c: v } }
  }
  const keep = ["MIDDLE", "curl", "last"]
  check("A1-codes-in-quotes", ALL6, curl((v) => `use ${v} MIDDLE\ncurl -u ${NAME}="${ESC}[0m${v}" h\nlast`), { keep })
  check("A1-user-longopt", ["redact"], curl((v) => `use ${v} MIDDLE\ncurl -s --user ${NAME}="${ESC}[0m${v}" h\nlast`), { keep })
  check("A1-stray-quote", ["redact", "redactText"], curl((v) => `use ${v} MIDDLE\ncurl -u ${NAME}="${v}'" h\n${ESC}[0mx\nlast`), { keep })
  check("A1-json-first-line", ["redact", "redactText"], curl((v) => `{"m":"use ${v} MIDDLE"}\ncurl -u ${NAME}="${ESC}[0m${v}" h\nlast`), { keep })
  check("A1-base", ALL6, () => {
    const v = val()
    return { input: `use ${v} MIDDLE\ncurl -u ${NAME}=${v} h${ESC}[0m\nlast`, secrets: { v } }
  }, { keep })
  check("A1-second-run", ["redact", "redactText"], () => ({ input: `curl -u ${NAME}=${MARK}`, secrets: {} }), { rerun: true })

  for (const [tag, arg] of [["obj", (v: string) => `{"id":"${v}"}`], ["pair", (v: string) => `k":"${v}`]] as const) {
    const a = (v: string) => `sshpass -p ${NAME}='${arg(v)}' h`
    const b = (v: string) => J({ [tag === "obj" ? "id" : "k"]: v, n: 1 })
    check(`A2-${tag}-one-line`, ["redactText", "redact", "redactDeep", "redactAll"], () => {
      const v = val()
      return { input: J({ a: a(v), b: b(v) }), secrets: { v } }
    })
    check(`A2-${tag}-two-lines`, ["redact", "redactJsonLine"], () => {
      const v = val()
      return { input: `${a(v)}\n${b(v)}`, secrets: { v } }
    })
  }
  check("A2-list", ["redact", "redactText"], () => {
    const v = val()
    return { input: J({ a: `sshpass -p ${NAME}='"a","${v}"' h`, b: J(["a", v, 1]) }), secrets: { v } }
  })

  const weak = () => val(9)
  check("A3-quote", ["redact", "redactText", "redactAll", "redactDeep"], () => {
    const w = weak()
    return { input: J({ a: `sshpass -p ${NAME}='${w}"' h`, b: J({ id: w, n: 1 }) }), secrets: { w } }
  }, { reps: 10 })
  check("A3-written-quote-two-lines", ["redact", "redactText", "redactAll"], () => {
    const w = weak()
    return { input: `sshpass -p ${NAME}='${w}\\"' h\n${J({ id: w, n: 1 })}`, secrets: { w } }
  }, { reps: 10 })

  for (const [tag, b] of [["plain", (s: string) => `x; ${TKU}="${s}"`], ["ticks", (s: string) => `x; ${TKU}="\`${s}\`"`], ["doc", (s: string) => J({ [TKU]: s })]] as const) {
    check(`A4-${tag}`, ["redactText", "redactJsonLine", "redactDeep"], () => {
      const v = val()
      const rest = val(18)
      return { input: J({ a: `sshpass -p ${NAME}=\\'${v}\\' h`, b: b(v + rest) }), secrets: { rest } }
    })
  }

  for (const [tag, arg] of [["behind", (v: string) => `"${v}${ESC}[31m"`], ["both", (v: string) => `"${ESC}[31m${v}${ESC}[31m"`], ["before-quote", (v: string) => `${v}"${ESC}[31m`]] as const) {
    check(`A5-${tag}`, ["redact", "redactText"], () => {
      const v = val()
      return { input: `use ${v} end\n${J({ id: v })}\nsshpass -p ${NAME}: '${arg(v)}' h`, secrets: { v } }
    })
  }

  // the other document holds the pair beside a further member, so it is no copy of the whole password
  for (const [tag, place] of [["slug", "eu-central-1"], ["word", "blue"], ["date", "release-2026-01-15"]] as const) {
    check(`A6-object-${tag}`, ["redact", "redactText"], () => ({ input: J({ a: `sshpass -p ${NAME}='{"region":"${place}"}' h`, b: J({ region: place, n: 1 }), c: `see ${place} end` }), secrets: {} }), { keep: ["region", `see ${place} end`] })
  }
  check("A6-list", ["redact", "redactText"], () => ({ input: J({ a: `sshpass -p ${NAME}='["alpha-zone-1","beta-zone-2"]' h`, b: J(["alpha-zone-1", "beta-zone-2", 1]) }), secrets: {} }), { keep: ["alpha-zone-1", "beta-zone-2"] })

  const shapes: Record<string, () => string> = { strong: () => val(9), letters: () => "Qwerty" + pick(LOW) + pick(LOW) + pick(LOW), ident: () => "myValue" + pick(UP) + "ame", digits: () => num(9) }
  for (const [tag, make] of Object.entries(shapes)) {
    check(`AR1-${tag}`, T, () => {
      const w = make()
      return { input: J({ a: `sshpass -p ${NAME}='${w}"' h`, b: `see ${w}" end` }), secrets: { w } }
    }, { reps: 5 })
  }
}

if (group === "B") {
  check("B-H1", ["redactText", "redactDeep", "redact", "redactJsonLine"], () => {
    const v = val()
    const a = val(10)
    const b = val(10)
    const n = num(16)
    const ab = `${a}]${b}`
    return { input: `["${PW}=",${n},"see\\n${NAME}=${v}","sshpass -p ${ab} h","${PW}=","${ab}"]`, secrets: { v, a, b } }
  }, { reps: 20 })

  const codes = "\\u001b[0m"
  const h2: Record<string, (n: string) => string> = {
    behind: (n) => `["${PW}=",${n},"zebra${codes}"]`,
    front: (n) => `["${PW}=",${n},"${codes}zebra"]`,
    both: (n) => `["${PW}=",${n},"${codes}zebra${codes}"]`,
    "in-name": (n) => `["${PW}=${codes}",${n},"zebra"]`,
  }
  for (const [tag, make] of Object.entries(h2)) {
    check(`B-H2-${tag}`, ["redactText", "redact"], () => {
      const n = num(16)
      return { input: make(n), secrets: { n } }
    }, { reps: 20, extra: (o) => (/[0-9]\[JANITOR|:[a-z-]+\][0-9]/.test(o) ? ["digit-beside-mark"] : []) })
  }
  check("B-H2-decoded-only", T, () => {
    const n = num(16)
    const v = val()
    return { input: `["${PW}=",${n},"zebra${codes}","see\\n${NAME}=${v}"]`, secrets: { n, v } }
  }, { reps: 20 })

  for (const len of [8, 9, 10, 12]) {
    check(`B-H3-z${len}`, ["redact", "redactText"], () => {
      const x = val(18) + pick(LOW)
      const z = val(len)
      return { input: `docker login -p${NAME}=${x}\\n${z}://u:${x.at(-1)}\\n${z}@h`, secrets: { x, z } }
    }, { reps: 20 })
  }

  check("B-H4", ["redact", "redactText"], () => {
    const a = val(10)
    const v = val()
    const n = num(16)
    const cut = v.slice(0, 9) + "\\u001b[m" + v.slice(9)
    return { input: `["${KEY}=${a}\\"${cut}","api_${"key"}=",${n},"\\"${PW}\\":\\"${v}\\" zebra"]`, secrets: { a, v, n } }
  }, { reps: 20 })

  check("B-H5a-curl", ["redact", "redactText"], () => {
    const v = val()
    const b = val()
    return { input: `${v} curl -u=${MARK}:${b}?api${"key"}=${v}`, secrets: { v, b } }
  })
  for (const sign of ["&x", ";x", "|x", "#x", ")x", "}x", "\\x", "<x"]) {
    check(`B-H5b-sign-${sign[0]}`, ["redact", "redactText"], () => {
      const a = val(9)
      const b = val(9)
      return { input: `${KEY}=${a}-${b}\nsee ${a}-${b}${sign} end`, secrets: { last10: (a + "-" + b).slice(-10) } }
    })
  }
  check("B-H5c-mark", ["redactText", "redactJsonLine", "redactDeep"], () => ({ input: J({ PW: 0, [PW]: `pwd=${MARK}`, log: `x pwd=${MARK} y` }), secrets: {} }), { keep: ["x pwd="] })
  check("B-H5c-value", ["redactText", "redactJsonLine", "redactDeep"], () => {
    const w = val(6)
    return { input: J({ [PW]: `pwd=${w}`, log: `x pwd=${w} y` }), secrets: { w } }
  }, { keep: ["x pwd="] })

  // H5d: what the scan would put in the vault for a value with a broken code start and a word behind it
  {
    const v = val()
    const texts: Record<string, string> = { "esc-bracket": `${TKU}=${v}...${ESC}[lantern`, "after-mark": `${TKU}=${v} ${MARK}...${ESC}[lantern`, glued: `${TKU}=${v}${ESC}[lantern`, written: `${TKU}=${v}\\u001b[lantern` }
    for (const [tag, text] of Object.entries(texts)) {
      const cells: Record<string, string> = {}
      for (const version of NAMES) {
        try {
          const s = await import(`${ROOTS[version]}/scan/redact.ts`)
          const { plan } = s.planRedaction(text, [], new Set(["secrets"]))
          if (plan === null) cells[version] = "no plan"
          else cells[version] = s.vaultEntries(plan).entries.map((e: any) => (e.value === v ? "value exact" : e.value.startsWith(v) ? `value+${e.value.length - v.length} chars, ends with 'l' of the word: ${e.value.endsWith("l")}` : `other len ${e.value.length}`)).join(", ") + `; rest of word shown: ${s.finalText(plan, ["u1", "u2", "u3"]).includes("antern")}`
        } catch (e) {
          cells[version] = "THREW " + (e as Error).message.slice(0, 60)
        }
      }
      show("B-H5d-" + tag, "scan planRedaction", cells)
    }
  }

  // repeated findings F1 to F7
  check("B-F1", ALL6, () => {
    const a = val()
    const b = val()
    return { input: `${KEY}=${a}:${b}\ncurl -u ${a}:${b} h`, secrets: { a, b } }
  })
  for (const [tag, user] of [["github", () => "svc-" + "gh" + "p_" + val(36)], ["marked", () => `svc-${MARK}`]] as const) {
    check(`B-F2-${tag}`, ALL6, () => {
      const v = val()
      return { input: `curl -u ${user()}:${v} h`, secrets: { v } }
    })
  }
  check("B-F3-docker", ["redactText", "redactJsonLine", "redactAll"], () => {
    const v = val(14)
    return { input: J({ a: `docker login -p \\\n${NAME}=${v}`, b: v }), secrets: { v } }
  }, { reps: 5 })
  check("B-F3-sshpass", ["redactText", "redactJsonLine", "redactAll"], () => {
    const v = val(14)
    return { input: J({ a: v, b: `sshpass -p"${PW}":"${v}` }), secrets: { v } }
  }, { reps: 5 })

  for (const size of [240_000, 480_000]) {
    const k = size / 12
    const p = "Ab1d"
    const cells: Record<string, string> = {}
    for (const version of NAMES) {
      const t = process.cpuUsage()
      const r = run(version, "redactText", `${KEY}=${p.repeat(k)}\nsee ${p.repeat(2 * k)} end`)
      const used = process.cpuUsage(t)
      cells[version] = `${Math.round((used.user + used.system) / 1000)} ms, copy shown ${r.includes(p.repeat(k))}`
    }
    show(`B-F4-periodic-${size / 1000}k`, "redactText CPU", cells)
  }

  const uses: Record<string, (x: string) => string> = { netrc: (x) => `machine h login u ${PW} ${x}`, config: (x) => `npm config set ${PW} ${x}`, query: (x) => `https://h.example/?${TK}=${x}` }
  const defs: Record<string, (x: string) => string> = { raw: (x) => `${KEY}="${x}"`, esc: (x) => `${KEY}="${x.replaceAll('"', '\\"')}"` }
  const signs: Array<[string, string, string[]]> = [["amp-quote", '&"', ["netrc", "config"]], ["semi-backslash", ";\\", ["netrc", "query"]], ["brace-quote", '}"', ["netrc"]], ["comma-quote", ',"', ["netrc"]], ["bel", BEL, ["config", "query"]], ["bar-code", "|" + ESC + "[0m", ["query"]]]
  for (const [tag, sign, where] of signs) {
    for (const use of where) {
      for (const [d, def] of Object.entries(defs)) {
        if (d === "esc" && !sign.includes('"')) continue
        check(`B-F5-${tag}-${use}-${d}`, T, () => {
          const a = val(12)
          const b = val(12)
          return { input: J({ a: def(a + sign + b), b: uses[use]!(a + sign + b) }), secrets: { a, b } }
        })
      }
    }
  }
  check("B-F5-member", ["redactJsonLine", "redactText"], () => {
    const a = val(12)
    const b = val(12)
    return { input: J({ x: J({ [PW]: `${a}&${TKU}=${b}` }), y: `see ${a}&${TKU}=${b} end` }), secrets: { a, b } }
  })

  for (const [tag, tail] of [["bare", ""], ["quote-brace", '"}'], ["quote-comma", '",']] as const) {
    check(`B-F6-${tag}`, T, () => {
      const w = val(9)
      return { input: J({ a: J({ x: `${TK}=\\${w}${tail}` }), b: `sshpass -p'${TK}=${w}${tail}'` }), secrets: { w } }
    }, { reps: 10 })
  }

  {
    const a = val()
    const b = val()
    const blocks = [{ type: "text", text: J({ a: `${a}!${b}://u:${b}@${ESC}[m${b}` }) }, { type: "text", text: J({ b: `${PW}=${a}!${b}` }) }]
    const cells: Record<string, string> = {}
    for (const version of NAMES) {
      const r = M[version].p.redactBlocks(blocks).content.map((x: any) => x.text).join("\n")
      cells[version] = `a shown ${times(r, a)}, b shown ${times(r, b)}`
    }
    show("B-F7a-blocks", "redactBlocks", cells)
  }
  check("B-F7b-second-run", ["redactText", "redact"], () => {
    const v = val()
    const w = val()
    return { input: `{"a":"${v}\\nabcmachine h login u ${PW} ${w}"}\nmysql -p'${v}\\nabc'`, secrets: { w } }
  }, { rerun: true })
  // F6 as rebuilt by a search over 600 forms: each broke the inner document at 3370bcfe and was kept by v0.4.0
  for (const [tag, pre, tail] of [["stray-quote", `${TK}='`, `"'`], ["brace", `${TK}='`, `"}'`], ["bs", `\\`, `'`]] as const) {
    check(`B-F6-found-${tag}`, T, () => {
      const w = val(9)
      return { input: J({ a: J({ x: `${TK}=\\${w}` }), b: `sshpass -p'${pre}${w}${tail} h` }), secrets: { w } }
    }, { reps: 10 })
  }
  // F7, second item: a second run over a tool password with a link code behind the mark
  check("B-F7b-link-code", ["redact", "redactText"], () => ({ input: `sshpass -p ${MARK}${ESC}]8;;http://h/a${ESC}\\`, secrets: {} }), { rerun: true, keep: [`${ESC}]8;;`] })
  check("B-F7c-semicolon", ["redact", "redactText"], () => {
    const v = val()
    return { input: `docker login ${PW}:${v}; \nmachine h login u ${PW} ${v};`, secrets: { v } }
  }, { extra: (o) => [`semicolons:${times(o, "; ") + (o.endsWith(";") ? 1 : 0)}`] })
}

if (group === "C") {
  const others: Record<string, (s: string) => string> = { run: (s) => `run; ${TKU}="${s}"`, ticks: (s) => `run; ${TKU}="\`${s}\`"`, tab: (s) => `x\t${TK}: ${s}`, line: (s) => `one\n${PW}="${s}" y`, option: (s) => `--${PW} "${s}"`, atab: (s) => `a\t${NAME}=${s}` }
  for (const tool of ["sshpass -p", "docker login -p"]) {
    for (const [tag, b] of Object.entries(others)) {
      for (const order of ["v-rest", "rest-v"]) {
        check(`C-L1-${tool.split(" ")[0]}-${tag}-${order}`, ["redactText", "redactBlocks"], () => {
          const v = val()
          const rest = val(18)
          return { input: J({ a: `${tool} ${NAME}=${v} ssh h`, b: b(order === "v-rest" ? v + rest : rest + v) }), secrets: { rest } }
        })
      }
    }
  }
  const tools: Record<string, (x: string) => string> = { sshpass: (x) => `sshpass -p "${NAME}=${x}" h`, curl: (x) => `curl -u "a:${x}" h`, mysql: (x) => `mysql "-p${x}" h`, openssl: (x) => `openssl enc -aes-256-cbc -k "${x}"` }
  for (const [code, seq] of Object.entries({ zero: "[0m", red: "[31m", erase: "[K", charset: "(B" })) {
    for (const [tool, make] of Object.entries(tools)) {
      if (code !== "zero" && tool !== "sshpass") continue
      check(`C-L2-${tool}-${code}`, ["redactJsonLine", "redactText", "redact"], () => {
        const v = val()
        return { input: J({ c: make(v + ESC + seq), o: `use ${v} end` }), secrets: { v } }
      })
    }
  }
  check("C-L3", ["redactText", "redactBlocks"], () => {
    const v = val()
    const rest = val(18)
    return { input: J({ a: `mysql -p${NAME}=${v} h`, b: `a\t${NAME}=${v}${rest}` }), secrets: { rest } }
  })
  for (const [tool, head] of [["sshpass", "sshpass -p "], ["docker", "docker login -p "], ["curl", "curl -u a:"], ["mysql", "mysql -p"]] as const) {
    for (const [tag, pre] of [["name", NAME + "="], ["tok", TK + "="], ["colon", TK + ": "]] as const) {
      for (const [q, ch] of [["sq", "'"], ["tick", "`"]] as const) {
        const arg = (v: string) => (tag === "colon" ? `${pre}\\${ch}${v}\\${ch}` : `${pre}\\${ch}${v}\\${ch}`)
        if (tool !== "sshpass" && !(tag === "name" && q === "sq")) continue
        check(`C-B1-${tool}-${tag}-${q}`, ["redact", "redactText", "redactAll", "redactJsonLine", "redactDeep"], () => {
          const v = val()
          return { input: J({ a: `${head}${arg(v)} h`, b: J({ q: `say "${v}"` }) }), secrets: { v } }
        })
      }
    }
  }
  const b2: Record<string, [(v: string) => string, (v: string) => string]> = {
    "tail-quote": [(v) => `sshpass -p ${NAME}='${v}"' h`, (v) => J([v])],
    "head-quote": [(v) => `sshpass -p ${NAME}='"${v}' h`, (v) => J([v])],
    "quote-brace": [(v) => `sshpass -p ${NAME}='${v}"}' h`, (v) => J({ id: v })],
    docker: [(v) => `docker login -p ${NAME}='${v}"' h`, (v) => J([v])],
    "no-name": [(v) => `sshpass -p '${v}"' h`, (v) => J([v])],
  }
  for (const [tag, [a, b]] of Object.entries(b2)) {
    check(`C-B2-${tag}`, ["redact", "redactText", "redactJsonLine", "redactAll"], () => {
      const v = val()
      return { input: `${a(v)}\n${b(v)}`, secrets: { v } }
    })
  }
  const b3: Record<string, () => Made> = {
    list: () => {
      const a = num(8)
      const b = num(8)
      return { input: `sshpass -p ${NAME}="${a},${b}" h\n{"l":[${a},${b}]}`, secrets: { a, b } }
    },
    exponent: () => {
      const n = num(8)
      return { input: `sshpass -p ${NAME}=e+${n} h\n{"l":1e+${n}}`, secrets: { n } }
    },
    words: () => {
      const n = num(8)
      return { input: `sshpass -p ${NAME}='null,true,${n}' h\n[null,true,${n}]`, secrets: { n } }
    },
    "one-doc": () => {
      const a = num(8)
      const b = num(8)
      return { input: `{"c":"sshpass -p ${NAME}='${a},${b}' h","l":[${a},${b}]}`, secrets: { a, b } }
    },
  }
  for (const [tag, make] of Object.entries(b3)) check(`C-B3-${tag}`, ["redact", "redactText", "redactJsonLine", "redactAll"], make)
  const b4: Record<string, () => Made> = {
    config: () => {
      const n = "1." + num(8) + "e+12"
      return { input: `[["",${n},"config set auth${"Token"} ${n}"]]`, secrets: { n } }
    },
    sshpass: () => {
      const n = "1." + num(8) + "e+12"
      return { input: `[["",${n},"sshpass -p${n}"]]`, secrets: { n } }
    },
    curl: () => {
      const a = num(8)
      const b = num(8)
      return { input: `[["",${a},${b},"curl -u:\\"${a}, ${b}"]]`, secrets: { a, b } }
    },
  }
  for (const [tag, make] of Object.entries(b4)) check(`C-B4-${tag}`, ["redact", "redactText", "redactJsonLine"], make)
  check("C-H1", T, () => ({ input: `sshpass -p ${NAME}=\\"release-2026-01-15\\" h\ngit checkout release-2026-01-15 end`, secrets: {} }), { keep: ["git checkout release-2026-01-15 end"] })
  for (const [tag, make] of Object.entries({
    docker: (v: string, w: string) => `docker login -p ${TK}=${v} h\n${v}mysql -p${w}`,
    sshpass: (v: string, w: string) => `sshpass -p ${NAME}=${v} h\n${v}mysql -p${w}`,
    curl: (v: string, w: string) => `sshpass -p ${NAME}=${v} h\n${v}curl -u a:${w}`,
  })) {
    check(`C-S1-${tag}`, ["redact", "redactText", "redactJsonLine", "redactAll"], () => {
      const v = val()
      const w = val(6)
      return { input: make(v, w), secrets: { w } }
    }, { rerun: true })
  }
}

if (group === "D") {
  const tools: Record<string, string> = { sshpass: "sshpass -pEY", mysql: "mysql -pEY", curl: "curl -u me:EY" }
  for (const [tool, head] of Object.entries(tools)) {
    for (const [tag, end] of [["link-end", `${ESC}]8;;${BEL} done`], ["plain", "if [ 1 ];;" + BEL + " x"], ["none", ""]] as const) {
      if (tool !== "sshpass" && tag !== "link-end") continue
      check(`D-B1-${tool}-${tag}`, ["redactText", "redactDeep", "redactJsonLine", "redact"], () => {
        const v = val(20)
        const w = val(20)
        const note = `${head}${ESC}]8;;${BEL}, ${ESC}(B${"Cook" + "ie"}:session=${v}${ESC}[J${w}` + (end === "" ? "" : `\nsee ${end}`)
        return { input: J({ note }), secrets: { v, w } }
      })
    }
  }
  const link = `${ESC}]8;;http://h/a${ESC}\\\\u001b[0m`
  const b2: Record<string, (v: string, w: string) => string> = {
    both: (v, w) => `${TK}="${v}${link}${w}`,
    "no-w": (v) => `${TK}="${v}${link}`,
    option: (_v, w) => ` --${PW} EY${link}${w}' x`,
  }
  for (const [tag, make] of Object.entries(b2)) {
    const made = (wrap: boolean) => () => {
      const v = val(20)
      const w = val(20)
      const text = make(v, w)
      const secrets: Record<string, string> = tag === "no-w" ? { v } : tag === "option" ? { w } : { v, w }
      return { input: wrap ? J({ note: text }) : text, secrets }
    }
    check(`D-B2-${tag}-json`, ["redactText", "redactJsonLine", "redactDeep"], made(true))
    check(`D-B2-${tag}-plain`, ["redactText", "redact"], made(false))
  }

  const direct = (id: string, args: [string, string, string], judge: (r: string) => string) => {
    const cells: Record<string, string> = {}
    for (const version of NAMES) {
      const f = M[version].p.hideBoth
      cells[version] = f === undefined ? "no hideBoth" : judge(f(...args, {}))
    }
    show(id, "hideBoth", cells)
  }
  {
    const s = val(20)
    const k = val(20)
    direct("D-F1", [`p=;${s};${k}`, `p=;${s};${MARK}`, `p=${MARK};${MARK}`], (r) => `s shown ${times(r, s)}, k shown ${times(r, k)}`)
  }
  {
    // the emoji is built apart: Bun rewrites a non-ASCII character in a String.raw template
    const face = String.fromCodePoint(0x1f601)
    const text = String.raw`{"k":", ` + face + String.raw`\u001b[0m\"\u001b[0m\n"}`
    const first = String.raw`{"k":", ` + face + String.raw`\u001b[0m\"\n"}`
    const second = String.raw`{"k":", ` + face + String.raw`\u001b[0m\"\u001b[0m"}`
    const inputs = [text, first, second].every((x) => parse(x) !== undefined)
    direct("D-F2", [text, first, second], (r) => `inputs parse ${inputs}, result parses ${parse(r) !== undefined}`)
  }
  direct("D-F3", ["x😀😁)", "x😁)", "x😀)"], (r) => `well formed ${(r as any).isWellFormed()}, length ${r.length}`)

  // F5: the second exception of docs/API.md: what redactJsonLine and redact keep of the link code
  check("D-F5-link-code", ["redactJsonLine", "redact", "redactText"], () => {
    const v = val(20)
    const w = val(20)
    return { input: J({ note: `sshpass -pEY${ESC}]8;;${BEL}, ${ESC}(B${"Cook" + "ie"}:session=${v}${ESC}[J${w}` }), secrets: { v, w } }
  }, { extra: (o) => [o.includes("\\u001b]8;;") ? "code-whole" : o.includes(";;\\u0007") ? "code-cut-before-;;" : "code-gone"] })
}

if (group === "SPEED") {
  // 500 places in one string of a JSON line, each a value cut by a colour code, plain words between
  const text = (size: number) => {
    const places = 500
    const per = Math.floor(size / places)
    let s = ""
    for (let i = 0; i < places; i++) {
      const v = val(20)
      const head = `${TK}=${v.slice(0, 10)}${ESC}[0m${v.slice(10)}\n`
      s += head + "word ".repeat(Math.max(1, Math.floor((per - head.length) / 5))) + "\n"
    }
    return J({ note: s })
  }
  for (const size of [125_000, 250_000, 500_000]) {
    const input = text(size)
    const cells: Record<string, string> = {}
    for (const version of NAMES) {
      if (Date.now() - START > 30000) {
        cells[version] = "not run"
        continue
      }
      const t = process.cpuUsage()
      const r = run(version, "redactText", input)
      const used = process.cpuUsage(t)
      cells[version] = `${Math.round((used.user + used.system) / 1000)} ms, marks ${times(r, "[JANITOR")}`
    }
    show(`D-time-${size / 1000}k`, "redactText CPU", cells)
  }
}

console.log(out.join("\n"))
console.log(`done ${group} in ${Date.now() - START} ms, ${out.length} lines`)
