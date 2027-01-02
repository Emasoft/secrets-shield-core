// every second-run change of NEW on random texts where RC9 is stable: does it hide more or show something
import { run } from "./lib.ts"; let n = 0, more = 0, shows = 0
const src = (await Bun.file("fuzz.ts").text()).split("let n = 0; const st")[0]!.replaceAll("process.argv.slice(2)", '["77","0",process.argv[2]]') + `
let n=0,ch=0,less=0,bare=0;const end=Date.now()+110000;const F=mode==="plain"?["redact","redactText"]:["redactText","redactJsonLine"]
while(Date.now()<end){const c=make(),t=build(c);n++;for(const f of F){const a=run("NEW",f,t);if(a===undefined)continue;const b=run("NEW",f,a);if(b===undefined||b===a)continue;const r=run("RC9",f,t);if(r===undefined||run("RC9",f,r)!==r)continue;ch++;if(c.sec.some(s=>sh(b,s)>sh(a,s)))less++;else bare++;if(isDoc(a)&&!isDoc(b))console.log("BROKEN by the second run");console.log(f,mask(a,Object.fromEntries(c.sec.map((s,i)=>["v"+i,s]))),"\\n   ->",mask(b,Object.fromEntries(c.sec.map((s,i)=>["v"+i,s]))))}}
console.log("second",mode,"texts",n,"changes where RC9 is stable",ch,"shows more",less)`
await Bun.write("sec-run.ts", src)
