// <lib>: the full path of a file made by: bun build core/index.ts --target=node --format=esm --outfile <lib>. Each text takes up to 60 s: run several shards at a time, and count the lines, because a time limit cuts cases off.
// node long-run-signs.mjs <lib> <what> <length> <shard> <shards>; what = "chars" (redact, one letter and one sign in turn) or an entry name (the fills that throw)
const [lib, what, length, shard, shards] = [process.argv[2], process.argv[3], Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6])]
const L = await import(lib)
const j = (...p) => p.join("")
const W = ["pa", "ss", "wo", "rd"].join("")
const heads = { none: "", assign: W + "=", quoted: W + ' = "', sk: j("s", "k-"), auth: j("Authoriz", "ation: Basic "), curl: j("curl -u a", ":"), jwt: j("ey", "JhbGciOiJIUzI1NiJ9.eyJ"), cookie: j("Cook", "ie: sid="), flag: "deploy --" + W + " " }
const rep = (unit, n) => unit.repeat(Math.ceil(n / unit.length)).slice(0, n)
const entries = { redact: t => L.redact(t), rt: t => L.redactText(t), line: t => L.redactJsonLine(JSON.stringify({ a: t })), cards: t => L.redactCards(t), email: t => L.redactEmails(t), home: t => L.redactHome(t, ["/Users/someone"]), ansi: t => L.redactAnsi(t), blocks: t => L.redactBlocks([{ type: "text", text: t }]), unl: t => L.redactUnlabeled(t) }
const todo = []
if (what === "chars") for (const c of "!#$%&'()*+,-./:;<=>?@[\\]^_`{|}~0AéZ") for (const h of ["assign", "quoted", "sk", "auth", "curl", "jwt"]) todo.push([h, "ab" + c, "redact"])
else for (const h of Object.keys(heads)) for (const u of ["a", "0123456789abcdef", "QmFzZTY0LXRleHQx/9+b", "a.b-c_d/", "1", "a@b."]) todo.push([h, u, what])
for (const [i, [h, unit, entry]] of todo.entries()) {
  if (i % shards !== shard) continue
  const text = heads[h] + rep(unit, length), t0 = performance.now()
  let r
  try { entries[entry](text); r = "ok" } catch (e) { r = e.name + " @" + (/at (\S+)/.exec((e.stack ?? "").split("\n").filter(l => l.includes("at ") && !l.includes("RegExp") && !l.includes("String."))[0] ?? "")?.[1] ?? "?") }
  console.log([entry, length, h, unit, Math.round(performance.now() - t0), r].join("\t"))
}
