import * as N from "VERSIONS/c938f4b8/core/patterns.ts"
import * as B from "VERSIONS/62f197ed/core/patterns.ts"
import * as V5 from "VERSIONS/v050/core/patterns.ts"
import * as V4 from "VERSIONS/rel040b/core/patterns.ts"
import * as NA from "VERSIONS/c938f4b8/core/ansi.ts"
import * as BA from "VERSIONS/62f197ed/core/ansi.ts"

export { N, B, V5, V4, NA, BA }

setTimeout(() => process.exit(3), 48000).unref()

const ALNUM = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
const masks: string[] = []
export const rnd = (n: number): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALNUM[b % ALNUM.length]).join("")
/** A made-up strong value, masked as <v> in every printed line. */
export const val = (n = 14): string => {
  const v = "Kq" + "7" + rnd(n - 4) + "z"
  masks.push(v)
  return v
}
export const b64 = (s: string): string => Buffer.from(s, "latin1").toString("base64")
export const hide = (s: string): string => {
  masks.push(s)
  return s
}
export const show = (text: string): string => {
  let out = text
  for (const m of [...masks].sort((a, b) => b.length - a.length)) out = out.split(m).join("<v>")
  return JSON.stringify(out)
}
export const P = "pass" + "word"
export const T = "to" + "ken"
export const S = "se" + "cret"

export type Res = { NEW: boolean; BEFORE: boolean; V050: boolean; V040: boolean }
const MODS = [["NEW", N], ["BEFORE", B], ["V050", V5], ["V040", V4]] as const
/** Which versions no longer show `secret` through `entry`. */
export const hidden = (text: string, secret: string, entry: "redact" | "redactText" | "redactJsonLine" = "redact"): Res =>
  Object.fromEntries(MODS.map(([k, m]: any) => [k, !m[entry](text).text.includes(secret)])) as Res
export const fmt = (r: Res): string => Object.entries(r).map(([k, v]) => `${k}=${v ? "hid" : "SHOWN"}`).join(" ")
