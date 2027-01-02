const P=await import(process.argv[2]+"/core/patterns.ts") as any;
const cpu=()=>{const u=process.cpuUsage();return(u.user+u.system)/1000};
const best=(f:()=>unknown,n=9)=>{let b=Infinity;for(let i=0;i<n;i++){const s=cpu();f();b=Math.min(b,cpu()-s)}return b};
const words="the quick build finished in 12 s and wrote dist/index.js for user";
const many=JSON.stringify({m:Array.from({length:3000},(_,i)=>`${words} ${i}`)});
const nested=JSON.stringify({m:Array.from({length:300},(_,i)=>JSON.stringify({a:`${words} ${i}`,b:[words,words]}))});
const code=Array.from({length:400},(_,i)=>`const value${i} = compute("${words}", ${i}); // ${words}`).join("\n");
const ansi=Array.from({length:400},(_,i)=>`\x1b[32mok\x1b[0m ${words} \x1b[1m${i}\x1b[0m`).join("\n");
const T:any={many,nested,code,ansi,ansiJson:JSON.stringify({c:ansi}),big:(words+"\n").repeat(16000)};
const out:string[]=[];
for(const[k,t]of Object.entries(T) as any)for(const f of["redact","redactText","redactJsonLine"]){if(f==="redactJsonLine"&&(k==="code"||k==="ansi"||k==="big"))continue;out.push(`${k}/${f} ${best(()=>P[f](t)).toFixed(0)}`)}
console.log(process.argv[2].slice(-9),out.join(" | "));
