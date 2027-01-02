// node long-run-entries.mjs <the library built for node>: started by long-run.test.ts. One line of JSON: what each entry point makes of texts with a run of 8 million letters (secrets-shield-core#111).
const L = await import(process.argv[2])
const basic = ["Authoriz", "ation: Basic "].join("")
const body = nth => Array.from({ length: 36 }, (_, i) => "aB3dE5fG7hJ9kL2mN4"[(i * 7 + nth * 5) % 18]).join("")
const key = nth => ["gh", "p_"].join("") + body(nth)
const fill = (unit, length) => unit.repeat(Math.ceil(length / unit.length)).slice(0, length)
const letters = length => fill("QmFzZTY0LXRleHQx/9+b", length)
// The last run is the one that Node gives up on. The first one is read by each pattern, and is shortened all the same when the text is read again: the second key stands where it is cut.
// WHY two: with the key in the run that Node gives up on, the key is hidden first, the mark splits the run, and nothing throws.
const text = `${key(0)}\n${letters(65_516)}/${key(1)}/${letters(1_200_000)}\n${key(2)}\n${basic}${letters(8_000_000)}\nthe end`
const calls = {
  redact: () => L.redact(text),
  redactText: () => L.redactText(text),
  redactAll: () => L.redactAll(text, []),
  redactAnsi: () => L.redactAnsi(text),
  // With each slash written as an escape: only the decoded string holds the whole run.
  redactJsonLine: () => {
    const done = L.redactJsonLine(JSON.stringify({ a: text }).replaceAll("/", "\\/"))
    return { text: JSON.parse(done.text).a, hits: done.hits }
  },
  redactDeep: () => {
    const done = L.redactDeep({ a: [text] })
    return { text: done.value.a[0], hits: done.hits }
  },
  redactBlocks: () => {
    const done = L.redactBlocks([{ type: "text", text }])
    return { text: done.content[0].text, hits: done.hits }
  },
}
const out = {}
for (const [name, call] of Object.entries(calls)) {
  const done = call()
  // Half a key that shows is a key that shows.
  const shown = [0, 1, 2].filter(nth => done.text.includes(body(nth).slice(0, 18)) || done.text.includes(body(nth).slice(18)))
  out[name] = { shown, keepsEnd: done.text.endsWith("\nthe end"), unread: done.hits["unread-run"] }
}
// The opt-in pass alone, whose pattern for hex digits gives up too.
out.redactUnlabeled = L.redactUnlabeled(`a ${fill("0123456789abcdef", 8_000_000)} b`)
// A run that is no secret: marked and counted, with the name in front of it, the other lines and the escape in front of it kept.
const path = fill("a.b/", 8_000_000)
out.plain = L.redactText(`${basic}${letters(8_000_000)}\nfile=${path}\nlast line`)
out.escaped = JSON.parse(L.redactText(JSON.stringify({ a: `x\n${path}`, b: basic + letters(8_000_000) })).text).a
// A hidden value that repeats itself, in a line of JSON beside a shorter run of the same letters (TRDD-4W9L14BF, item 30): a value of 1.6 million took 36 s, and the time grew with the square of the length.
const name = ["pass", "word="].join("")
const before = process.cpuUsage()
const repeating = JSON.parse(L.redactJsonLine(JSON.stringify({ a: `${letters(2_000_000)}\n${name}${letters(4_000_000)}\nthe end` })).text).a
const used = process.cpuUsage(before)
out.repeating = { end: repeating.slice(2_000_000), seconds: (used.user + used.system) / 1e6 }
console.log(JSON.stringify(out))
