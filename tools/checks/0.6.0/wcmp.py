import json,sys,collections
F=['redact','redactText','redactText JSON','redactJsonLine']
for new in sys.argv[2:]:
  for i in range(4):
    w=[];br=[0,0];n=0
    for sd in sys.argv[1].split(','):
      a=json.load(open(f'/tmp/rc9/jan/w{sd}-v040.json'));b=json.load(open(f'/tmp/rc9/jan/w{sd}-{new}.json'))
      for (x,ra),(y,rb) in zip(a,b):
        assert x==y; n+=1
        br[0]+=ra[i][2] in'BT'; br[1]+=rb[i][2] in'BT'
        if rb[i][0]>max(ra[i][0],7) or rb[i][1]>max(ra[i][1],7): w.append((x,ra[i],rb[i]))
    print(new,F[i],'rows',n,'worse',len(w),'broken/throws old,new',br)
    if new.startswith('v050'):
      for q in w[:12]: print('    ',q)
