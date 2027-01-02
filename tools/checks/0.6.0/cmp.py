br=lambda x:sum(1 for y in x.values() if y[2].startswith('BROKEN'))
print('broken v040',br(b),{v:br(d[v]) for v in d})
for v in d:
  w=[k for k in d[v] if d[v][k][0]>b[k][0]+8 or d[v][k][1]>b[k][1]+6]
  print(v,'worse rows where v040 broke the JSON',sum(b[k][2].startswith('BROKEN') for k in w),'of',len(w))
