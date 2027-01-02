const [file, label] = process.argv.slice(2)
const { redact } = await import(file)
for (const [shape, unit] of [['one letter', 'a'], ['letters and digits', 'mQw7Zk3Xv9Zq7W'], ['words with blanks', 'mQw7Zk3Xv9Zq7W ']]) {
  const got = []
  for (const size of [500000, 2000000, 6000000]) {
    try { redact(unit.repeat(Math.ceil(size / unit.length))); got.push(size + ' ok') } catch (e) { got.push(size + ' THROW ' + e.constructor.name) }
  }
  console.log(label + ' | ' + shape + ' | ' + got.join(', '))
}
