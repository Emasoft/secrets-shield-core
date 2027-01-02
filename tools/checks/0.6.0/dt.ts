const P=await import(process.argv[2]+"/core/patterns.ts") as any;const cpu=()=>{const u=process.cpuUsage();return(u.user+u.system)/1000};const best=(f:()=>unknown)=>{let b=Infinity;for(let i=0;i<9;i++){const s=cpu();f();b=Math.min(b,cpu()-s)}return b.toFixed(0)};
const w="the quick build finished in 12 s and wrote dist/index.js for user\n";
const rows={rows:Array.from({length:3000},(_,i)=>({id:`id-${i}`,name:"ann",token_count:"12",key:`row${i}`,author:"bob",text:w}))},file={stdout:w.repeat(16000),stderr:"",key:"x"},bigkey={sessionLog:w.repeat(16000)};
console.log(process.argv[2].slice(-9),"rows",best(()=>P.redactDeep(rows)),"file",best(()=>P.redactDeep(file)),"big under a judged name",best(()=>P.redactDeep(bigkey)));
