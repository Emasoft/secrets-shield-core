// scan plan of coded secrets: final text against the core output and the original, restore done by hand, place of each value. usage: bun scanfz.ts <root> <seed> <secs> [plant]
const [root, sd, secs, plant] = process.argv.slice(2) as string[], J = JSON.stringify, E = "\x1b", B = "\\"
const S: any = await import(root + "/scan/redact.ts"), L: any = await import(root + "/scan/jsonl.ts"), m: any = await import(root + "/core/patterns.ts")
let x = Number(sd) * 7919 + 1; const rnd = (n: number) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >>> 8) % n }, pick = <T,>(l: readonly T[]) => l[rnd(l.length)]!
const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", w = (n: number) => Array.from({ length: n }, () => abc[rnd(abc.length)]).join(""), TK = "to" + "ken", PW = "pass" + "word"
const code = () => pick([E + "[0m", E + "[31m", E + "[01;31m" + E + "[K", E + "(B", E + "]8;;http://h/a" + E + B, B + "u001b[0m", B + "x1b[31m", B + "e[m", "^[[0m", E, E + "["])
const safe = ["zebra", "lantern", "harbor", "walnut"]
const st: Record<string, number> = {}, ex: Record<string, number> = {}; const add = (k: string, s?: () => string) => { st[k] = (st[k] ?? 0) + 1; if (s && (ex[k] = (ex[k] ?? 0) + 1) <= 3) console.log(k + "\n  " + s().replaceAll("JANITOR-REDACTED", "M").replaceAll("REDACTED-BY-SECRET-SHIELD", "SM").replaceAll(E, "^E")) }
const end = Date.now() + Number(secs) * 1000
while (Date.now() < end) {
  const known = w(12), sec = () => pick([() => "gh" + "p_" + w(36), () => "sk-" + "ant-api03-" + w(40), () => "API_KEY=" + w(14), () => "API_KEY=" + known, () => known, () => "https://u:" + w(12) + "@h/x", () => "Bearer " + w(30), () => "sshpass -p " + w(12), () => "c\x75rl -u me:" + known + " h", () => `"${PW}": "${w(12)}"`])()
  const cut = (s: string) => { const i = 1 + rnd(s.length - 1); return s.slice(0, i) + code() + s.slice(i) }
  const part = () => pick([sec, () => cut(sec()), () => cut(cut(sec())), () => sec() + code() + w(5), () => sec() + code() + pick(safe), () => sec() + code() + code() + " " + pick(safe), () => code() + sec() + code(), () => sec() + code() + sec(), () => pick(safe) + code() + w(3), () => pick(safe), () => code(), () => "\n"])()
  const t = Array.from({ length: 1 + rnd(7) }, () => part() + pick([" ", "\n", ": ", ", ", "\t", "", ";"])).join(""), jl = rnd(2) === 1, P = new Set(["secrets"]), text = jl ? J({ a: t, b: part(), n: 12 }) + "\n" + J([part(), "zebra"]) + "\n" : t, T = jl ? "jsonl " : "text "
  let p: any; try { p = jl ? L.planJsonl(text, [], P, "nonce1") : S.planRedaction(text, [], P) } catch (e) { add(T + "throws", () => String(e)); continue }
  const core = jl ? text.split("\n").map(l => l ? m.redactJsonLine(l).text : l).join("\n") : m.redact(text).text
  if (!p.plan) { add(T + "NULL", ex[T + "NULL"]! >= 3 ? undefined : () => text + "\n  " + core); continue } if (p.plan.stretches.length === 0) { add(T + "none"); continue }
  const s = S.sweepPlan(p.plan), { entries, slot } = S.vaultEntries(s), ids = entries.map((_: any, i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")), us = slot.map((i: number) => ids[i]); let f: string = S.finalText(s, us); if (plant) f = f.replace(/zebra/, "") + known
  const val = new Map<string, string>(entries.map((e: any, i: number) => [ids[i], e.value])); if (!S.restoreCheck(s, f, us, (u: string) => val.get(u) ?? null, text)) add(T + "restore check fails", () => text + "\n  " + f)
  const MK = /\[REDACTED-BY-SECRET-SHIELD\. [^\]]*\]/g; let hand = f.replace(MK, q => { const id = /[0-9a-f]{8}-0000-4000-8000-\d{12}/.exec(q)?.[0]; return id ? val.get(id) ?? "?" : q })
  if (!jl && hand !== text) add(T + "restore by hand differs", () => text + "\n  " + f + "\n  " + hand); if (jl && hand !== text) add(T + "restore by hand differs")
  const out = f.replace(MK, "\u0001"), c2 = core.replace(/\[JANITOR-REDACTED:[a-z-]+\]/g, "\u0001")
  // every run of 5 characters of the new text must stand in the core output at least as often
  const cn = (q: string, r: string) => q.split(r).length - 1; let more = false; for (const r of new Set(out.match(/[A-Za-z0-9_-]{5}/g) ?? [])) if (cn(out, r) > cn(c2, r) && !(jl && /u001b|x1b/.test(r))) more = true
  if (more) add(T + "SHOWS MORE than the core", () => text + "\n  " + core + "\n  " + f)
  for (const q of safe) if (cn(c2, q) > cn(out, q)) { add(T + "hides a word the core shows", () => text + "\n  " + core + "\n  " + f); break }
  if (jl && f.trim().split("\n").some(l => { try { JSON.parse(l); return false } catch { return true } })) add(T + "BROKEN", () => text + "\n  " + f)
  if (entries.some((e: any) => e.value === "" || !text.includes(e.value))) add(T + "vault value not in the text"); add(T + "written") }
console.log(root.slice(9), "seed", sd, J(st))
