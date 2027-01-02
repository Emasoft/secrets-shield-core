import { readFileSync, writeFileSync } from 'node:fs'
writeFileSync(import.meta.dir + '/lib2.ts', readFileSync('../r10/lib.ts', 'utf8').replace(process.env.VERSIONS + '/final46', process.env.VERSIONS + '/c96a36d0').replace("NEW: process.env.VERSIONS + '/c96a36d0'", "NEW: process.env.VERSIONS + '/524215f1'"))
