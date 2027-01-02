// redactDeep(o) against redactJsonLine(JSON.stringify(o)): what does one hide that the other shows
const X="/REPO/.claude/worktrees/next/core/patterns.ts";const P=await import(X) as any,O=await import(process.argv[3]!+"/core/patterns.ts") as any;
let s=Number(process.argv[2]);const rnd=()=>{s=(s+0x6D2B79F5)|0;let q=Math.imul(s^(s>>>15),1|s);q=(q+Math.imul(q^(q>>>7),61|q))^q;return((q^(q>>>14))>>>0)/4294967296},pick=<T>(l:T[])=>l[Math.floor(rnd()*l.length)]!;
const A="abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789",mk=(n:number)=>Array.from({length:n},()=>A[Math.floor(rnd()*A.length)]).join("");let S:string[]=[];const sec=()=>{const v=mk(pick([8,12,16,24,40]))+"7Q";S.push(v);return v};
const words=["a","user","db","x","my","aws","api","access","secret","token","password","pass","key","auth","authorization","session","cookie","credential","private","client","gitlab_session","_authToken","npm","heroku","slack","url","id","name","content","stdout","path","page","next","sign","signature","bearer","jwt","storage","account","redis","azure","twilio","datadog","stripe","password=","token: ","Jwt:Secret"];
const key=()=>pick([()=>pick(words),()=>pick(words)+pick(["_","-",".",""])+pick(words),()=>(pick(words)+"_"+pick(words)).toUpperCase(),()=>{const w=pick(words);return pick(words)+w[0]!.toUpperCase()+w.slice(1)}])();
const str=()=>pick([sec,sec,()=>"Basic "+sec(),()=>"Bearer "+sec(),()=>"see "+sec(),()=>"password="+sec(),()=>sec()+'"',()=>"\x1b[0m"+sec(),()=>"a\n"+sec(),()=>JSON.stringify({[key()]:sec()}),()=>"word",()=>"9.9.9",()=>"C:\\"+sec(),()=>"session="+sec()+"; a=1"])();
const val=(d:number):any=>d>2||rnd()<.6?str():pick([()=>[val(d+1),str()],()=>({[key()]:val(d+1),[key()]:val(d+1)}),()=>7])();
const flat=(v:any,k="",o:[string,string][]=[])=>{if(typeof v==="string")o.push([k,v]);else if(Array.isArray(v))for(const x of v)flat(x,k+"[]",o);else if(v&&typeof v==="object")for(const[n,x]of Object.entries(v))flat(x,n,o);return o};
let n=0,deepShows=0,jsonShows=0,older=0,shape=0,again=0;const ex=new Map<string,number>();const end=Date.now()+50000;
while(n<12000&&Date.now()<end){S=[];const o={[key()]:val(0),[key()]:val(0)};n++;const d=P.redactDeep(o).value,q=O.redactDeep(o).value,j=JSON.parse(P.redactJsonLine(JSON.stringify(o)).text);const[fd,fj,fq]=[flat(d),flat(j),flat(q)];if(fd.length!==fj.length)shape++;
 const has=(f:[string,string][],v:string)=>f.some(([,x])=>x.includes(v.slice(0,7)));
 for(const v of S){const a=has(fd,v),b=has(fj,v);if(a&&!b){deepShows++;const w=fd.find(([,x])=>x.includes(v.slice(0,7)))!;const e=w[0]+" | "+w[1].replaceAll(/[A-Za-z0-9]{6,}7Q/g,"<v>").replaceAll("\x1b","^");ex.set(e,(ex.get(e)??0)+1)}if(!a&&b)jsonShows++;if(a&&!has(fq,v))older++}
 const t=P.redactDeep(d).value;if(S.some(v=>!has(fd,v)&&has(flat(t),v)))again++}
console.log({n,deepShowsMore:deepShows,jsonShowsMore:jsonShows,worseThanOld:older,shape,shownBySecondRun:again});for(const[k,c]of[...ex].slice(0,14))console.log(c,k)
