import { readFileSync, writeFileSync } from 'node:fs'
const f = process.argv[2]!; let s = readFileSync(f, 'utf8')
const rep = (a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a); s = s.replace(a, () => b) }
rep('the coordinator dropped part 1 while I worked.', 'part 1, WRITTEN_END, was NOT checked, a message of the coordinator dropped it while I worked.')
rep('are safe.', 'are safe. These limits are read from `propagates` (`patterns.ts:300-318`); tested were a 19-character number with a sign, one with a point (17) and one with an `e`, not the limits themselves.')
rep('and behind `sshpass -p` alone in RC8, OLD and NEW.', 'and `{"command":"sshpass -p <N>","lat":<N>}` breaks in RC8, OLD and NEW while V040 keeps JSON (it hides nothing there; shared with RC8, so a note).')
rep('So on real text the new line almost never acts.', 'So the new line almost never acts on real text, and these runs say next to nothing about what it does when it acts: that rests on the made-up texts.')
writeFileSync(f, s)
