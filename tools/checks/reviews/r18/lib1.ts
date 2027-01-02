export const ROOTS: Record<string, string> = { V040: process.env.VERSIONS + "/rel040b", RC8: process.env.VERSIONS + "/rc8", RC9: process.env.VERSIONS + "/rc9", RC10: process.env.VERSIONS + "/v5", OLD: process.env.VERSIONS + "/vp", NEW: process.env.VERSIONS + "/r11" }
let x = 1
export const seed = (n: number) => { x = n * 7919 + 1 }
export const rnd = (n: number) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >>> 8) % n }
const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const word = (n: number) => Array.from({ length: n - 1 }, () => abc[rnd(abc.length)]).join("") + String(2 + rnd(8))
export const cpu = (f: () => void) => { const a = process.cpuUsage(); f(); const u = process.cpuUsage(a); return Math.round((u.user + u.system) / 1000) }
