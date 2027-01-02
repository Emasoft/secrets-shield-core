import sys
O=sys.argv[1]; p=O+'/fuzz.ts'; s=open(p).read(); a="  if (mode === 'json') {"
def r(x,y):
    global s
    assert x in s,x
    s=s.replace(x,y)
r(a,open(O+'/aimgen.txt').read()+a)
r("mode === 'json' ? ['redact'","mode !== 'plain' && obj(t) ? ['redact'")
r("shrink, docs, VS","shrink, docs, VS, obj")
r("mode === 'nums' ? [","mode === 'aimnn' ? ['dig', 'flo', 'list', 'neg', 'exp', 'short', 'let', 'slug'] : mode === 'nums' ? [")
r("seed(Number(sd) * 31 + mode!.length)","seed([...mode!].reduce((a, c) => a * 33 + c.charCodeAt(0), Number(sd) * 7919) % 1e9)")
# json kinds hide other classes behind the known new break: a switch without them
r(": Object.keys(kinds)",": Object.keys(kinds).filter(k => k !== 'json' || process.argv[5] === 'withjson')")
open(p,'w').write(s)
