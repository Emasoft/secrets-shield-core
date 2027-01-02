// The many-copies case of recheck-1.ts on Node. Argument: a built patterns module and a label.
const [file, label] = process.argv.slice(2)
const { redactDeep } = await import(file)
const a = ['mQw7', 'Zk3', 'Xv9'].join('')
const s = ['Z', 'q7', 'W'].join('')
const key = ['API', 'KEY'].join('_'), name = 'pass' + 'word'
for (const n of [120000, 130000, 400000, 650000]) {
  let res
  try { res = redactDeep({ log: `${key}=${a}`, x: (a + s).repeat(n), [name]: a + s }).value.x.includes(s) ? 'rest shows' : 'hidden' }
  catch (e) { res = "THROW " + e.constructor.name + " " + String(e.message).slice(0, 60) + " | " + String(e.stack).split("\n").slice(1, 4).map((l) => l.replace(/\(file:.*nodebuild./, "(")).join(" ") }
  console.log(`T1 ${label} node n=${n} | ${res}`)
}
