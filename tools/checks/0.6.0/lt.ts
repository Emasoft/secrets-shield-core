import {readdirSync,readFileSync,statSync} from "node:fs";
const N=await import("/REPO/.claude/worktrees/next/core/patterns.ts") as any,O=await import(process.argv[2]!+"/core/patterns.ts") as any;
const until=Date.now()+Number(process.argv[3])*1000,part=Number(process.argv[4]);let files=0,bytes=0,diff=0,i=0;const ex=new Map<string,number>();
const near=/[<>][A-Za-z_][A-Za-z0-9_.-]*(?:=|:)/;
const walk=(d:string)=>{let es;try{es=readdirSync(d,{withFileTypes:true})}catch{return}for(const e of es){if(Date.now()>until)return;const p=d+"/"+e.name;if(e.isSymbolicLink()||[".git","target","DerivedData"].includes(e.name))continue;if(e.isDirectory()){walk(p);continue}if(!/\.(ts|tsx|js|mjs|jsx|py|md|html?|xml|svg|vue|swift|java|cs|php|rs|go|txt|log|sh|css|yml|yaml)$/.test(e.name)||i++%3!==part)continue;let s="";try{if(statSync(p).size>3e5)continue;s=readFileSync(p,"utf8")}catch{continue}files++;bytes+=s.length;
 for(const l of s.split("\n"))if(l.length<3000&&near.test(l)){const a=O.redact(l).text,b=N.redact(l).text;if(a!==b){diff++;const q=e.name.split(".").pop()+" "+b.replace(/\[JANITOR[^\]]*\]/g,"<R>").trim().slice(0,110).replace(/[A-Za-z0-9+\/]{20,}/g,"{long}");ex.set(q,(ex.get(q)??0)+1)}}}};
for(const r of process.argv.slice(5))walk(r);
console.log(JSON.stringify({files,mb:(bytes/1e6).toFixed(0),lines:diff}));for(const[k,c]of[...ex].slice(0,25))console.log(c,k);
