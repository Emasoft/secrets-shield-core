// Generator of texts with planted made-up values.
import { w, PW, TK, rand } from "./lib.ts"
export type Case = { text: string; secrets: string[]; shape: string }
const CK = w("Coo", "kie"), AK = w("API_", "KEY"), SE = w("sec", "ret")
const BEGIN = w("-----BEGIN RSA PRIV", "ATE KEY-----"), END = w("-----END RSA PRIV", "ATE KEY-----")
export function gen(g: any): Case {
  const secrets: string[] = []
  const pool: string[] = []
  const value = (): string => {
    if (pool.length && g.chance(0.35)) return g.pick(pool)
    let v = rand(g, 10 + g.int(14)) + g.int(10) + "q"
    if (g.chance(0.1)) v = rand(g, 6) + g.pick(["\"", "\\", "/", ",", "é", "😀", "{", "}", "]", " ", "%", "+", "="]) + rand(g, 7) + "3"
    if (pool.length && g.chance(0.12)) v = g.chance(0.5) ? g.pick(pool) + rand(g, 9) + "5" : rand(g, 9) + "5" + g.pick(pool)
    if (g.chance(0.08)) v = String(10000000 + g.int(89999999)) + (g.chance(0.5) ? String(g.int(1e8)) : "")
    pool.push(v); secrets.push(v)
    return v
  }
  const token = () => { const t = g.pick([() => w("gh", "p_") + rand(g, 36), () => w("gl", "pat-") + rand(g, 20), () => w("AK", "IA") + rand(g, 16, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), () => w("sk-", "ant-") + rand(g, 40), () => w("xo", "xb-") + rand(g, 12, "0123456789") + "-" + rand(g, 24)])(); secrets.push(t); return t }
  const code = () => g.pick(["\x1b[31m", "\x1b[0m", "\\e[m", "\\u001b[1m", "\x1b]8;;", "\x07", "\\033[0m", "\x1b(B", "^[[0m"])
  const cutv = () => { const v = value(); if (!g.chance(0.15)) return v; const at = 1 + g.int(v.length - 1); return v.slice(0, at) + code() + v.slice(at) }
  const name = () => g.pick([PW, TK, AK, SE, "DB_" + PW.toUpperCase(), "access_" + TK, "session", "pwd"])
  const card = () => { const c = w("4111", "1111", "1111", "1111"); secrets.push(c); return c }
  const frag = (): string => g.pick([
    () => name() + "=" + cutv(), () => name() + "=", () => name() + ": " + cutv(), () => name() + ":", () => "export " + name() + "=\"" + cutv() + "\"", () => name() + "=\"" + cutv(), () => name() + "=\"",
    () => name() + "=\x27" + cutv() + "\x27", () => CK + ": sid=" + cutv() + "; b=" + value(), () => CK + ": sid=", () => CK + ": a=;", () => "Set-" + CK + ": s=" + value() + "; Path=/",
    () => "c\x75rl -u me:" + cutv() + " https://h.io/x", () => "c\x75rl -u", () => "c\x75rl -b \"a=" + value() + "\"", () => "mysql -u root -p" + value(), () => "mysql -u root -p", () => "sshpass -p " + cutv(), () => "sshpass -p " + name() + "=" + cutv(),
    () => "https://u:" + cutv() + "@h.io/p", () => "https://h.io/?" + TK + "=" + value(), () => "Authorization: Bearer " + value() + rand(g, 8), () => "Bearer \"" + rand(g, 20) + "\"", token, token,
    () => token() + code() + "-" + name() + "=" + value(), () => BEGIN, () => END, () => BEGIN + "\n" + rand(g, 30) + "\n" + END, () => "//r.io/:_auth" + w("To", "ken") + "=" + value(),
    () => "machine h.io login me " + PW + " " + value(), () => "--" + PW + " " + cutv(), () => "--" + PW + "=\"" + cutv() + "\"", () => "<b>" + name() + "=\"" + value() + "\"</b>", () => "<b>" + name() + ":\"+x+\"</b>",
    () => value(), () => cutv(), () => "", () => "x", () => "a b", () => ",", () => "[", () => "{", () => "}", () => "\\", () => "\"", () => ":", () => "/tmp/x", () => "é\u2028x", () => "\ue000", () => "\ue001\ue000", () => "[JANITOR-" + "REDACTED:assignment]", () => card(), () => code() + "x", () => "setenv(\"" + name() + "\", \"" + value() + "\")", () => name(), () => "\t\r\n" + name() + "=" + value(),
  ])()
  const str = (): string => { let s = frag(); while (g.chance(0.22)) s += g.pick([" ", "\n", "\t", "; ", "", ",", code()]) + frag(); return s }
  const num = () => g.pick([() => g.int(10), () => 48213377 + g.int(1e6), () => Number(w("4111", "1111", "1111", "1111")), () => -1.5e10, () => 12345.678, () => 1e-7])()
  const node = (d: number, sd: number): any => {
    const k = g.r()
    if (d > 0 && k < 0.22) return Array.from({ length: g.int(3) }, () => node(d - 1, sd))
    if (d > 0 && k < 0.45) return obj(d - 1, sd)
    if (sd > 0 && k < 0.53) return print(g.chance(0.5) ? obj(1, sd - 1) : [node(1, sd - 1)])
    if (k < 0.62) return num()
    if (k < 0.68) return g.pick([true, false, null])
    return str()
  }
  const key = () => (g.chance(0.45) ? name() : g.chance(0.12) ? str() : g.chance(0.15) ? CK : g.pick(["a", "b", "log", "cmd", "env", "", "n"]))
  const obj = (d: number, sd: number): any => Object.fromEntries(Array.from({ length: g.int(3) + (d > 1 ? 1 : 0) }, () => [key(), node(d, sd)]))
  const print = (o: any): string => {
    const ind = g.pick([undefined, undefined, 1, 2, "\t"])
    let t = JSON.stringify(o, null, ind)
    if (g.chance(0.1)) t = t.replaceAll("/", "\\/")
    if (g.chance(0.1)) t = t.replace(/[^\x00-\x7f]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))
    if (g.chance(0.12)) t = t.replaceAll("\n", "\r\n")
    if (g.chance(0.05)) t = t.replace(/:/, " : ")
    return t
  }
  const doc = () => print(g.chance(0.6) ? obj(2, 3) : Array.from({ length: 1 + g.int(4) }, () => node(1, 3)))
  const k = g.r()
  if (k < 0.45) return { text: doc() + (g.chance(0.2) ? "\n" : ""), secrets, shape: "whole" }
  if (k < 0.6) return { text: JSON.stringify(g.chance(0.6) ? obj(2, 3) : [node(1, 3), node(1, 2)]), secrets, shape: "line" }
  const lines = Array.from({ length: 1 + g.int(5) }, () => { const r = g.r(); const p = g.pick(["", "", "  ", "\t"]); return r < 0.35 ? doc().split("\n").map(l => p + l).join("\n") + (g.chance(0.25) ? "," : "") : r < 0.55 ? JSON.stringify(obj(2, 2)) + (g.chance(0.4) ? "," : "") : str() })
  return { text: lines.join(g.chance(0.15) ? "\r\n" : "\n"), secrets, shape: "mixed" }
}
