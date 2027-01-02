// node long-copies.mjs <old lib> <new lib> <seed> <seconds> : the same result from both libraries, on made-up texts where hidden values repeat themselves and overlap (card 4W9L14BF, item 30).
// A library is core/index.ts built into one file: bun build core/index.ts --target=node --outfile=<lib>. LONG_FORM in core/patterns.ts sends only values of 8,192 characters or more through placeOfLong, so build the new
// library a second time and set `LONG_FORM = 8192` to 6 and `LONG_HEAD = 64` to 3 in it: then every value goes that way. To see that a fault is found, spoil placeOfLong in a third copy.
const [a, b] = [await import(process.argv[2]), await import(process.argv[3])]
let state = Number(process.argv[4]) * 7919 + 1
const r = n => ((state = (state * 48271) % 2147483647) >> 4) % n
const of = list => list[r(list.length)]
const j = (...p) => p.join("")
const W = j("pa", "ss", "wo", "rd")
const count = { texts: 0, different: 0, marks: 0, "texts with a copy": 0, "over 256 values": 0 }
const letters = n => Array.from({ length: n }, () => of("aB3dE5fG7/+x9_".slice(0, 2 + r(12)))).join("")
const name = () => of([W + "=", W + ": ", `--${W} `, W.toUpperCase() + "=", `"${W}": "`, j("api_", "key = '")])
const until = performance.now() + Number(process.argv[5]) * 1000
while (performance.now() < until) {
  const many = r(25) === 0
  const values = Array.from({ length: many ? 260 + r(60) : 1 + r(4) }, () => { const unit = letters(1 + r(9)); return j(of(["", "Q9", "k"]), unit.repeat(1 + r(many ? 4 : 12)), of(["", "", "Z7", "/"])).slice(0, 90).padEnd(7, "Zq8") })
  let text = ""
  for (const v of values) {
    const copy = () => of([v, v + v, v.slice(r(5)) + v, v + v.slice(0, r(v.length)), v.slice(0, -1) + "#", encodeURIComponent(v), JSON.stringify(v).slice(1, -1), "x" + v, v.slice(1 + r(4))])
    for (let i = r(3); i > 0; i--) text += copy() + of([" ", "\n", "", ", ", "/"])
    text += name() + v + of(["\n", " ", '"\n', "' "])
    for (let i = r(3); i > 0; i--) text += copy() + of([" ", "\n", "", "."])
  }
  for (const run of [L => L.redact(text), L => L.redactText(text), L => L.redactDeep({ a: text, b: [values[0], text.slice(5)] }), L => L.redactJsonLine(JSON.stringify({ a: text, b: values[0] }))]) {
    const [x, y] = [a, b].map(L => { try { return JSON.stringify(run(L)) } catch (e) { return "E " + e.message } })
    count.texts++
    if (x !== y) { count.different++; if (count.different < 3) console.log("DIFFERENT", x.length, y.length) }
    const marks = x.split("JANITOR-REDACTED").length - 1
    count.marks += marks
    if (marks > values.length) count["texts with a copy"]++
    if (many) count["over 256 values"]++
  }
}
console.log(JSON.stringify(count))
