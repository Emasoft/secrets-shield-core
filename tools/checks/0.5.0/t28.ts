const { redact } = await import(`${process.argv[2]}/core/patterns.ts`)
for (const k of process.argv.slice(3).map(Number)) { let b = 1e9; for (let i = 0; i < 3; i++) { const u = process.cpuUsage(); redact(`a='${' '.repeat(k)}z`); const d = process.cpuUsage(u); b = Math.min(b, (d.user + d.system) / 1000) } console.log(k, Math.round(b), 'ms CPU') }
