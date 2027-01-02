B=$1; v="qZ7Lm"; for op in jsonl all both ansi none home; do for c in "docker login -u u -p $v r" "docker -D login -p $v r" "curl -u joe:$v https://h" "curl -nu joe:$v https://h" "curl --user joe:$v https://h"; do python3 -c "
import json,sys
op,c=sys.argv[1:]
d={'t':json.dumps({'c':c}) if op=='jsonl' else c}
if op!='none': d['op']=op
if op in('all','both','home','ansi','jsonl'): d['homes']=[]
print(json.dumps(d))" $op "$c"; done | node $B | grep -c "$v" | sed "s/^/$op still visible: /"; done
