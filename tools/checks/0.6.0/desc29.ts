const N = await import("/REPO/.claude/worktrees/next/core/patterns.ts");
const O = await import("/tmp/ssc-v5/core/patterns.ts");
const texts = ["stored in keychain","read from env","mot de passe","managed by terraform","stored in system keychain","loaded from vault at boot","votre mot de passe","passwort bitte hier eingeben","generated during first boot","ask your team lead","correct horse battery staple","amber kite river stone lamp"];
const forms: [string,(t:string)=>string][] = [["yaml",t=>`password: "${t}"`],["json",t=>`{"password": "${t}"}`],["code",t=>`const password = "${t}"`]];
for (const t of texts) console.log(t, "|", forms.map(([n,f]) => `${n} next=${N.redact(f(t)).text.includes(t)?"visible":"HIDDEN"} 0.5.0=${O.redact(f(t)).text.includes(t)?"visible":"HIDDEN"}`).join(" | "));
