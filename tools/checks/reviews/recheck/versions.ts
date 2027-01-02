// The versions that the recheck programs compare. NEW is this checkout. The others are folders under VERSIONS, each made with `git archive <commit> | tar -x -C <folder>`.
import { resolve } from "node:path"
const under = (name: string): string => {
  if (process.env.VERSIONS === undefined) throw new Error("set VERSIONS to the folder that holds 62f197ed, v050 and rel040b")
  return resolve(process.env.VERSIONS, name)
}
export const ROOTS: Record<string, string> = {
  NEW: resolve(import.meta.dirname, "../../../.."),
  /** `next` before the rules for credential files (#110) */
  BEFORE: under("62f197ed"),
  V050: under("v050"),
  V040: under("rel040b"),
}
