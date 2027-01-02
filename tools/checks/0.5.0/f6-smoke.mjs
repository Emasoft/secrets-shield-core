import { spawnSync } from "node:child_process"
const v = "hunter2" + "secret9", ask = (r) => { const p = spawnSync("node", [process.argv[2]], { input: JSON.stringify(r) + "\n", encoding: "utf8" }); return p.stdout.trim() }
const out = [ask({ op: "jsonl", t: JSON.stringify({ "password=": v, c: `sshpass -p ${v} ssh h` }), homes: [], passes: ["secrets"] }), ask({ op: "both", t: `[INFO] ${JSON.stringify({ a: ["API" + "_KEY="], b: "" })}`, homes: [] }), ask({ t: `xxxx${"AI" + "za" + "aB3dE5f".repeat(5)} end` }), ask({ op: "all", t: `curl -u a:${v} h`, homes: [] })]
for (const o of out) console.log(o.includes(v) ? "LEAK" : "ok", o)
