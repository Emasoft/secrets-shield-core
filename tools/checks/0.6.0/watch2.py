# snapshots of one session: its descendants, plus processes on its terminal that lost their parent. args: root pid, seconds, out
import subprocess,sys,time,collections,os
root,secs,out=int(sys.argv[1]),float(sys.argv[2]),sys.argv[3]; end=time.time()+secs; f=open(out,'w'); me=os.getpid()
tty=subprocess.run(['ps','-o','tty=','-p',str(root)],capture_output=True,text=True).stdout.strip()
while time.time()<end:
    o=subprocess.run(['ps','-axo','pid=,ppid=,tty=,comm='],capture_output=True,text=True,errors='replace').stdout.splitlines(); K=collections.defaultdict(list);C={};T={}
    for l in o:
        a=l.split(None,3)
        if len(a)==4: p=int(a[0]); K[int(a[1])].append(p); C[p]=os.path.basename(a[3]); T[p]=(int(a[1]),a[2])
    n=set();s=[root]
    while s:
        for k in K[s.pop()]:
            if k!=me and k not in n: n.add(k); s.append(k)
    lost=[p for p,(pp,t) in T.items() if pp==1 and t==tty and p not in n]
    f.write(f"{time.strftime('%H:%M:%S')} {len(n)} {len(lost)} {len(C)} | "+'; '.join(f'{c}x {k}' for k,c in collections.Counter(C[x] for x in n).most_common(8))+'\n'); f.flush(); time.sleep(.02)
