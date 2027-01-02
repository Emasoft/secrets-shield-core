const [file, label] = process.argv.slice(2)
const { redact } = await import(file)
const v = ['y','Qw7zX','k9Vh3j','Rt'].join(''), key = ['API','KEY'].join('_')
const text = key + '=' + v + '\n' + 'a'.repeat(6000000)
try { console.log(label + ' | secret beside the long word: ' + (redact(text).text.includes(v) ? 'shows' : 'hidden')) } catch (e) { console.log(label + ' | secret beside the long word: THROW ' + e.constructor.name) }
let low = 2000000, high = 6000000
while (high - low > 200000) { const mid = (low + high) >> 1; try { redact('a'.repeat(mid)); low = mid } catch { high = mid } }
console.log(label + ' | largest ok ' + low + ', smallest throw ' + high)
