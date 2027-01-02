// <lib>: the full path of a file made by: bun build core/index.ts --target=node --format=esm --outfile <lib>. Each text takes up to 60 s: run several shards at a time, and count the lines, because a time limit cuts cases off.
// node long-run-heads.mjs <lib> <entry> <length> <shard> <shards> : which texts throw, one line each
const [lib, entry, length, shard, shards] = [process.argv[2], process.argv[3], Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6])]
const L = await import(lib)
const j = (...p) => p.join("")
const W = ["pa", "ss", "wo", "rd"].join("")
const heads = {
  none: "", assign: W + "=", quoted: W + ' = "', colon: j("to", "ken: '"), sk: j("s", "k-"), hf: j("h", "f_"), bearer: j("Bear", "er "), auth: j("Authoriz", "ation: Basic "),
  curl: j("curl -u a", ":"), flag: "deploy --" + W + " ", url: j("postgres://u", ":"), key: j("-----BEGIN ", "PRIVATE KEY-----\n"), json: j("{\"api_", "key\": \""), cookie: j("Cook", "ie: sid="), jwt: j("ey", "JhbGciOiJIUzI1NiJ9.eyJ"), esc: "\x1b[31m",
}
const rep = (unit, n) => unit.repeat(Math.ceil(n / unit.length)).slice(0, n)
const fills = {
  a: n => "a".repeat(n), b64: n => rep("QmFzZTY0LXRleHQx/9+b", n), hex: n => rep("0123456789abcdef", n), words: n => rep("some words in a line ", n), lines: n => rep("line of text here\n", n),
  csv: n => rep("12,ab;", n), quotes: n => rep("\"k\":\"v\",", n), back: n => rep("\\n", n), dots: n => rep("a.b-c_d/", n), eq: n => rep("a=b&", n), sgr: n => rep("\x1b[0mab", n), spaces: n => " ".repeat(n), uni: n => rep("é漢", n), blanklines: n => rep("\n", n), b64lines: n => rep("QmFzZTY0LXRleHQx/9+bQmFzZTY0LXRleHQx/9+bQmFzZTY0LXRleHQx/9+b\n", n),
}
const run = { text: t => L.redact(t), rt: t => L.redactText(t), line: t => L.redactJsonLine(JSON.stringify({ a: t })), all: t => L.redactAll(t, ["/Users/someone"]), ansi: t => L.redactAnsi(t), blocks: t => L.redactBlocks([{ type: "text", text: t }]), unl: t => L.redactUnlabeled(t) }[entry]
let i = 0
for (const [h, head] of Object.entries(heads)) for (const [f, fill] of Object.entries(fills)) {
  if (i++ % shards !== shard) continue
  const text = head + fill(length)
  const t0 = performance.now()
  let r
  try { const out = run(text); r = "ok" } catch (e) { r = (e.name + " " + e.message).slice(0, 60) + " @" + (/at (\S+)/.exec((e.stack ?? "").split("\n").filter(l => l.includes("at ") && !l.includes("RegExp") && !l.includes("String."))[0] ?? "")?.[1] ?? "?") }
  console.log([entry, length, h, f, Math.round(performance.now() - t0), r].join("\t"))
}
