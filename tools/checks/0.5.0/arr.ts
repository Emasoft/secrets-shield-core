const v = 'Zq7Lm4' + 'Rt9Wx2', N = ['v041', 'v050', 'next']; const M = await Promise.all(N.map(x => import('/REPO/.claude/worktrees/' + x + '/core/patterns.ts')))
for (const item of [`password=${v}`, `password=\nword ${v}`, `password=\nwordpassword=${v}`, `password=a\nb${v}`, `token: x\n${v}`, `password=${v}\n`, `password=${v} `, `password=\n${v}`, `password=\\${v}`, `password=\t${v}"`, `password="${v}"`]) {
  const t = JSON.stringify({ l: [item, 7] }, null, 2)
  console.log(JSON.stringify(item).replaceAll(v, '<v>').padEnd(36), N.map((n, i) => n + ' ' + ['redact', 'redactText', 'redactJsonLine'].map(f => { try { const o = M[i]![f](t).text; let ok = 'json'; try { JSON.parse(o) } catch { ok = 'BROKEN' } return ok + (o.includes(v) ? '+shows' : '') } catch { return 'REFUSED' } }).join(',')).join(' | '))
}
