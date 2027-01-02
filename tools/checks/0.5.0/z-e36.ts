// end to end: random strings from shapes, compares new with v0.4.0 and with the two single readings
const N=process.argv[2]!, seed0=Number(process.argv[3]), count=Number(process.argv[4])
const P=await import(N+"/core/patterns.ts"),O=await import(process.env.OLD + "/core/patterns.ts")
let s=seed0;const r=(n:number)=>{s=(s*1103515245+12345)%2147483648;return Math.floor(s/65536)%n}
const AL="abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const sec=()=>{let o="";for(let i=0;i<20;i++)o+=AL[r(AL.length)];return o.slice(0,9)+"7Q"+o.slice(11)}
const E="\x1b",B="\x07"
const code=()=>[`${E}[0m`,`${E}[J`,`${E}(B`,`${E}[K`,`${E}]8;;${B}`,`${E}]8;;http://h/a${B}`,`${E}]8;;http://h/a${E}\\`,`${E}];;${B}`,"\\u001b[0m","\\u001b(B","\\u001b]8;;\\u0007","\\u001b]8;;http://h/a\\u001b\\\\","",""][r(14)]!
let leak=0,worse=0,broke=0,n=0,lines=0,lost=0
for(let k=0;k<count;k++){const S:string[]=[];const v=()=>{const x=sec();S.push(x);return x};const parts:string[]=[]
 for(let i=1+r(6);i>0;i--){const c=code
  parts.push([()=>`sshpass -pEY${c()}, ${c()}Cookie:session=${v()}${c()}${v()}`,()=>`token="${v()}${c()}${c()}${v()}`,()=>`password=${v()}${c()}`,()=>` --password EY${c()}${c()}${v()}' x`,()=>`see ${c()} done`,()=>`if [ 1 ];;${B} x`,()=>`line <${k}-${i}> ok`,()=>`curl -u me:${c()}${v()} ${c()}, x`,()=>`mysql -pEY${c()}, ${c()}Cookie:session=${v()}${c()}${v()}`][r(9)]!())}
 const t=parts.join("\n"),d=1+r(3);let j=t;for(let i=0;i<d;i++)j=JSON.stringify(i===0?{note:j}:{m:j})
 for(const f of ["redactText","redactJsonLine"]){n++;let a:string,b:string;try{a=P[f](j).text}catch{broke++;continue}try{b=O[f](j).text}catch{b=S.join(" ")}
  try{let x=JSON.parse(a);for(let i=1;i<d;i++)x=JSON.parse(x.m);for(const m of t.matchAll(/line <\d+-\d+> ok/g)){lines++;if(!x.note.includes(m[0]))lost++}}catch{broke++}
  for(const x of S)if(a.includes(x)&&!b.includes(x)){worse++;if(worse<=2)console.log(f,d,JSON.stringify(t).replace(new RegExp(S.join("|"),"g"),m=>m===x?"<X>":"<V>"))}else if(a.includes(x))leak++}}
console.log({seed0,n,worse,broke,bothShow:leak,lines,lost})
