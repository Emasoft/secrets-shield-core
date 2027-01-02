// The versions for a.ts (ordinary texts) and b.ts (real forms) of the attack on #110. See versions.ts.
import { ROOTS } from "../versions.ts"

const [N, B, V5, V4] = (await Promise.all(["NEW", "BEFORE", "V050", "V040"].map(k => import(`${ROOTS[k]}/core/patterns.ts`)))) as Array<typeof import("../../../../../core/patterns.ts")>
const [NA, BA] = (await Promise.all(["NEW", "BEFORE"].map(k => import(`${ROOTS[k]}/core/ansi.ts`)))) as Array<typeof import("../../../../../core/ansi.ts")>
const [n, b, v5, v4] = [N!, B!, V5!, V4!]
export { n as N, b as B, v5 as V5, v4 as V4, NA, BA }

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
const MODS = [["NEW", n], ["BEFORE", b], ["V050", v5], ["V040", v4]] as const
/** Which versions no longer show `secret` through `entry`. */
export const hidden = (text: string, secret: string, entry: "redact" | "redactText" | "redactJsonLine" = "redact"): Res =>
  Object.fromEntries(MODS.map(([k, m]: any) => [k, !m[entry](text).text.includes(secret)])) as Res
export const fmt = (r: Res): string => Object.entries(r).map(([k, v]) => `${k}=${v ? "hid" : "SHOWN"}`).join(" ")
