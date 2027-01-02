// Slack rules with the flag on the whole pattern against an older version (secrets-shield-core#41): OLD=<folder of the older version> bun tools/checks/0.6.0/slack-flags.ts <seed>, 40 seconds. bad must be 0.
const V="../../../core/", O=process.env.OLD+"/core/"
const [n,o,na,oa]=await Promise.all([V+"patterns.ts",O+"patterns.ts",V+"ansi.ts",O+"ansi.ts"].map(f=>import(f))) as any[]
let s=Number(process.argv[2]); const r=(k:number)=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s%k}
const A="ABCDEFabcdef0123456789KkSs", w=(k:number)=>Array.from({length:k},()=>A[r(A.length)]).join(""), cs=(t:string)=>[...t].map(c=>r(3)?c:c.toUpperCase()).join("")
const J=["xo","xa"], part=[()=>cs(J[1]+"pp-")+r(10)+"-"+w(3+r(9))+"-"+r(99999)+"-"+w(4+r(20)),()=>cs(J[0]+"xe.xox"+"bpa"[r(3)]+"-")+r(10)+"-"+w(160+r(10)),()=>cs(J[0]+"xe-")+r(10)+"-"+w(143+r(8)),()=>cs(J[0]+"xb-")+w(8+r(12)),()=>" ",()=>"\u212a\u017f"[r(2)],()=>"\x1b[31m",()=>"xxxxxxxx",()=>'"',()=>"\\n",()=>"token=",()=>w(1+r(5)),()=>"-",()=>"[JANITOR-REDACTED:slack-token]"]
const end=Date.now()+40000; let runs=0,bad=0,hit=0,plant=0
while(Date.now()<end){const t=Array.from({length:2+r(6)},()=>part[r(part.length)]!()).join("");const j=JSON.stringify({a:t})
 for(const [f,x] of [["redact",t],["redactText",t],["redactText",j],["redactJsonLine",j]] as const){let a,b;try{a=JSON.stringify(o[f](x))}catch(e){a="E"+e}try{b=JSON.stringify(n[f](x))}catch(e){b="E"+e}runs++;if(a!==b)bad++;if(/slack-(app|config)/.test(a))hit++}
 const a=JSON.stringify(oa.redactAnsi(t)),b=JSON.stringify(na.redactAnsi(t));runs++;if(a!==b)bad++
 if(JSON.stringify(n.redact(t))!==JSON.stringify(n.redact(t+"!")))plant++}
console.log(JSON.stringify({runs,bad,slackHits:hit,plantedDifferencesSeen:plant}))
