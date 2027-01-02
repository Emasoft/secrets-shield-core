import re,os,sys,time,collections
roots=sys.argv[3:]
R=re.compile(r'(?:[?&]|&amp;|\\+u0026|%26)(X-Amz-Signature|X-Goog-Signature|sig|signature)(?:=|%3D)([A-Za-z0-9%+/=_.~-]*)',re.I)
end=time.time()+float(sys.argv[2]); part=int(sys.argv[1]); n=b=0; c=collections.Counter(); ex=collections.defaultdict(set)
SK={'.git','target','DerivedData','.venv','.next'}
for r in roots:
  for d,ds,fs in os.walk(r):
    ds[:]=sorted(x for x in ds if x not in SK)
    for f in fs:
      if sum(map(ord,f))%6!=part: continue
      p=os.path.join(d,f)
      if time.time()>end: print('stopped by time in',r[-20:]); break
      try:
        if os.path.getsize(p)>3_000_000: continue
        t=open(p,encoding='utf8',errors='strict').read()
      except Exception: continue
      n+=1; b+=len(t)
      if 'ig' not in t: continue
      for m in R.finditer(t):
        v=m.group(2); k=m.group(1).lower(); 
        shape='empty' if not v else 'under20' if len(v)<20 else 'hex64+' if re.fullmatch(r'[0-9a-f]{64,}',v) else 'hex' if re.fullmatch(r'[0-9a-f]+',v) else 'nodigit' if not re.search(r'\d',v) else 'mixed'
        c[(k,shape)]+=1
        if shape in('nodigit','hex','mixed') and len(ex[(k,shape)])<6: ex[(k,shape)].add((f[:30],len(v),re.sub(r'[0-9]','9',re.sub(r'[a-z]','a',re.sub(r'[A-Z]','A',v)))[:34]))
    else: continue
    break
print(part,'files',n,'MB',b//1000000,dict(c)); [print('   ',k,e) for k,e in ex.items()]
