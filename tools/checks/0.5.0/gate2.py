import sys; sys.path.insert(0,sys.argv[1]); sys.dont_write_bytecode=True
import cpv_skillaudit_native as s
for f in sys.argv[2:]:
    for r in s.scan_content(open(f).read(),'core/'+f.split('/core/')[-1] if '/core/' in f else 'scan/'+f.split('/')[-1]):
        if r['severity'] in('critical','high','medium'): print(f[-45:],r['ruleId'],r['severity'],r['line'],str(r['match'])[:60])
print('done',len(sys.argv)-2)
