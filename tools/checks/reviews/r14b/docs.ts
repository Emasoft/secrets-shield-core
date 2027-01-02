import { isDoc } from "./lib.ts"
/** the promised documents of a text, as [first line, last line] or whole */
export function docsOf(t: string): Array<[number, number]> {
  if (isDoc(t)) return [[-1, -1]]
  const L = t.split("\n"), res: Array<[number, number]> = []
  let open = -1, bl = ""
  for (const [i, l] of L.entries()) {
    const m = /^(\s*)(\S?)/.exec(l)!
    if ("{[".includes(m[2]!) && m[2] !== "") { if (isDoc(l.trimEnd().replace(/,$/, ""))) { res.push([i, i]); continue } if (open < 0 || m[1]!.length <= bl.length) { open = i; bl = m[1]! } }
    else if ("}]".includes(m[2]!) && m[2] !== "" && open >= 0 && m[1] === bl) { if (isDoc(L.slice(open, i).join("\n") + "\n" + m[2]) && /^\s*[}\]],?\s*$/.test(l)) res.push([open, i]); open = -1 }
  }
  return res
}
