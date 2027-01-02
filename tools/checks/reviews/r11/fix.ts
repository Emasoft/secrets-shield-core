import { readFileSync, writeFileSync } from 'node:fs'
const f = process.argv[2]!; let s = readFileSync(f, 'utf8')
const rep = (a: string, b: string) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a); s = s.replace(a, () => b) }
rep('No throw that is new.', 'No throw that is new. NEW only, no secret shown: hit counts one too high in rare texts (N2), 8 times the time of RC8 on a long list of numbers (part 4), a few more values behind a secret name hidden (N6).')
rep('\n## Processor time', `- N6. The clean run had 6 texts of 1468 that NEW alone changes (5 redact, 1 redactText). The three printed all hold a name of a secret with an ordinary word behind a broken link: \`token: <broken link><link>@h/https://u:README.md\` becomes \`token: ...[M:assignment]\`; \`password=https://examp<link>\\\\x1b[mnpm run\`. NEW now reads the value behind the link as RC8 reads it without one. No fault in my reading; the other 3 were only counted. 126 more texts were changed by BASE too.\n\n## Processor time`)
rep('The long list of numbers takes 8 times the time of RC8 in redactText (a mark for each number), still in step.', 'Slower by a constant, NEW only: the long list of numbers takes 8 times the time of RC8 in redactText (1102 ms against 139 at 512K) and 2.7 times in redactAnsi (367 against 136), as each number now becomes a mark.')
rep('so rule 4 is not judged by it', 'so it says little about rule 4; 6 are NEW only, see N6')
rep('Not finished in 170 s: time2.ts, both runs (t1 after `marks`, t2 after `escs16`), and key2.ts', 'Not finished in 170 s (exit 124): time2.ts, both runs (t1 after `marks`, t2 after `escs16`); time3.ts `parts`, first run (after redact); and key2.ts')
rep('- Few texts per seed', `- fuzz3 and fuzz4 skip texts of the shapes of F1 and F2 before any check (marks seed 2: 235 of 765; links seed 2: 223 of 687; links seeds 5, 7, 9: 78%), so another fault in such a text would not be seen there. Seed 1 (fuzz2) had no filter.
- The check "more counts than marks + 1" ran only in fuzz2, seed 1. After it only "more than RC8 and V040, with no more marks" and the two zero checks ran. In seed 1 it reported 1 text in parts that BASE and RC8 count alike, and 2 in links that NEW alone counts high (\`{assignment:2, huggingface-token:2}\` against 1 and 1, with one mark of each); these belong to N2.
- Two commands went to the background after 180 s while I started the next one, so for some minutes more than 3 scripts may have run at the same time.
- Few texts per seed`)
writeFileSync(f, s)
