// node long-run-fix.mjs <lib> <shard> <shards> [<entry> [<unit>]] : every entry point on texts that throw without the second try (secrets-shield-core#111). <lib> as in long-run-heads.mjs.
// Each text holds a run of 1.2 million characters with a made-up key where the shortened run is cut, a key in front of it, one behind it, and then a run of 8 million behind a name, the one that throws.
// Prints one line per text; anything but "ok" is a fault. "ok 2" needed the second try, which leaves the run of 1.2 million unread and counts it; "ok 1" shows no sign of one.
// 400 texts of up to 20 s each: count the lines, a time limit cuts texts off.
const [lib, shard, shards] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])]
const L = await import(lib)
const j = (...p) => p.join("")
const W = j("pa", "ss", "wo", "rd")
const heads = { none: "", assign: W + "=", quoted: W + ' = "', sk: j("s", "k-"), basic: j("Authoriz", "ation: Basic "), curl: j("curl -u a", ":"), jwt: j("ey", "JhbGciOiJIUzI1NiJ9.eyJ"), flag: "deploy --" + W + " " }
const N = 8_000_000, KEPT = 65_536, REPEATS = "QmFzZTY0LXRleHQx/9+b"
// WHY base64 that does not repeat itself and base64 that does (REPEATS): until item 30 of card 4W9L14BF was repaired, a hidden value that repeats itself took minutes in a long line of JSON.
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
let state = 7
const base64 = n => { const out = Buffer.alloc(n); for (let i = 0; i < n; i++) out[i] = A.charCodeAt(((state = (state * 48271) % 2147483647) >> 8) % 64); return out.toString("latin1") }
const rep = (unit, n) => (unit === "base64" ? base64(n) : unit.repeat(Math.ceil(n / unit.length)).slice(0, n))
const body = nth => Array.from({ length: 36 }, (_, i) => "aB3dE5fG7hJ9kL2mN4"[(i * 7 + nth * 5) % 18]).join("")
const key = nth => j("gh", "p_") + body(nth)
const deepText = v => JSON.stringify(v)
const entries = {
  redact: t => L.redact(t), text: t => L.redactText(t), all: t => L.redactAll(t, ["/Users/someone"]), unlabeled: t => L.redactAll(t, [], new Set(["secrets"]), { secrets: { unlabeled: true } }),
  line: t => L.redactJsonLine(JSON.stringify({ a: t, b: key(3) })), slashes: t => L.redactJsonLine(JSON.stringify({ a: t, b: key(3) }).replaceAll("/", "\\/")), lines: t => L.redactText(JSON.stringify({ n: 1, a: t }).replaceAll("/", "\\/") + "\n" + JSON.stringify({ b: key(3) })),
  deep: t => { const r = L.redactDeep({ a: [t], b: key(3) }); return { text: deepText(r.value), hits: r.hits } }, blocks: t => { const r = L.redactBlocks([{ type: "text", text: t }, { type: "tool_result", content: key(3) }]); return { text: deepText(r.content), hits: r.hits } }, ansi: t => L.redactAnsi(t),
}
let i = 0
for (const [e, run] of Object.entries(entries)) for (const [h, head] of Object.entries(heads)) for (const unit of ["a", "0123456789abcdef", "base64", "a.b-c_d/", REPEATS]) {
  if ((process.argv[5] ?? e) !== e || (process.argv[6] ?? unit) !== unit || i++ % shards !== shard) continue
  const text = `${key(0)}\n${rep(unit, KEPT - 20)}/${key(1)}/${rep(unit, 1_200_000)}\n${key(2)}\n${head}${rep(unit, N)}\nthe end`
  const t0 = performance.now()
  let r = "ok"
  try {
    const out = run(text)
    // A half of a key that shows counts too.
    const seen = [0, 1, 2, 3].filter(n => out.text.includes(body(n).slice(0, 18)) || out.text.includes(body(n).slice(18)))
    if (seen.length) r = "SHOWN " + seen
    else if (!out.text.includes("end")) r = "the end is gone"
    else if (L.countOf(out.hits) === 0) r = "no hit counted"
    else if (/line|slashes/.test(e)) for (const l of out.text.split("\n")) JSON.parse(l)
    if (r === "ok") r = out.hits["unread-run"] > 0 ? "ok 2" : "ok 1"
    r += " " + out.text.length + " " + JSON.stringify(out.hits)
  } catch (error) { r = "THROWS " + error.name + " " + String(error.message).slice(0, 60) }
  console.log([e, h, unit.slice(0, 4), Math.round(performance.now() - t0), r].join("\t"))
}
