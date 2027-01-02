S=/tmp/ssc-final38; cd $S; O=/tmp/g38-out; mkdir -p $O; L=/tmp/g38-jobs.txt; : > $L
j(){ echo "$1|$2" >> $L; }
files=($(find core scan tools -name '*.test.ts' | sort))
for p in 0 1 2; do part=(); for i in {1..${#files[@]}}; do (( i % 3 == p )) && part+=("./${files[$i]}"); done; { bun test "${part[@]}" > $O/suite$p.txt 2>&1; echo "suite$p exit $?" >> $O/_suite.txt; } & done; wait; echo "SUITE $(cat $O/_suite.txt | tr '\n' ';')"
for s in 0 1 2 3; do j real$s "bun /tmp/r13.ts $s 4"; done
for s in 21 22; do j mask$s "bun /tmp/g38c-mask.ts $s"; done; for s in 13 14 15 16; do j cut$s "bun /tmp/g38c-cut.ts $s"; done; for s in 15 16; do j after$s "bun /tmp/g38c-after.ts $s"; done
for f in split leak near keys3 jan plainpw text; do j c-$f "bun /tmp/g38c-$f.ts"; done
for x in 64 59 56 50; do j x-$x "bun /tmp/g38x-$x.ts"; done
j x44r "bun /tmp/g38x-44.ts 61 200000 redact"; j x44t "bun /tmp/g38x-44.ts 62 200000 redactText"; j x44l "bun /tmp/g38x-44.ts 63 200000 redactJsonLine"
for s in 0 1 2 3 4 5 6 7; do j w$s "bun /tmp/g38x-90.ts $s 8 $S"; j jan$s "env OLD=/tmp/h3/hooks/secret-shield/patterns.ts bun /tmp/g38x-90.ts $s 8 $S"; done
for s in 0 1 2 3 4 5; do j q$s "bun /tmp/g38x-91.ts $S $s"; done
for s in 71 72 73 74 75 76 77 78; do j rnd$s "bun /tmp/y-j7.ts $s 12000 $S"; done; for s in 71 72 73; do j glue$s "bun /tmp/z-n2.ts $s $S 15000"; done
for s in 0 1 2 3; do j plain$s "bun /tmp/r14.ts $s 4"; done
j json1 "bun /tmp/z-n5.ts $S"; j json2 "bun /tmp/z-n6.ts $S"
for f in patterns escape redact_bridge; do j ubs-$f "ubs --ci --only=js core/$f.ts"; done
for s in 3 4 5; do j e2e$s "bun /tmp/z-e36.ts $S $s 4000"; done; j join1 "env P=/tmp/k38-patterns.ts bun /tmp/z-k17.ts 21"; j join2 "env P=/tmp/k38-patterns.ts bun /tmp/j37.ts 21"
for s in 11 12 13 14 15 16; do j prop$s "bun /tmp/p50.ts $S $s 60"; done
echo "START $(date +%H:%M) jobs $(grep -c '' $L)"
seq 1 $(grep -c '' $L) | xargs -P 5 -n 1 zsh /tmp/g38-one.sh
echo "END $(date +%H:%M)"

bun /tmp/k6.ts $S > $O/speed1.txt 2>&1; bun /tmp/z-h18.ts $S > $O/speed2.txt 2>&1; key='select(.type=="finding")|"\(.path):\(.line) \(.kind) x\(.count)"'
for t in "llm /CODE/llm-externalizer" "janitor /CODE/ai-maestro-janitor/ai-maestro-janitor"; do n=${t%% *}; d=${t#* }
for v in 22 38; do (cd /tmp/ssc-final$v && nice bun scan/scan.ts --jobs 4 --file-timeout-base 600 --out /tmp/g38-$n-$v.jsonl "$d" > /tmp/g38-$n-$v.out 2>&1); echo "$n $v $(jq -c 'select(.type=="summary")|{complete,files_scanned,findings,elapsed_s}' /tmp/g38-$n-$v.jsonl)"; jq -r "$key" /tmp/g38-$n-$v.jsonl | sort > /tmp/g38-$n-$v.txt; done
echo "$n only rc7: $(comm -23 /tmp/g38-$n-22.txt /tmp/g38-$n-38.txt | grep -c '')  only now: $(comm -13 /tmp/g38-$n-22.txt /tmp/g38-$n-38.txt | grep -c '')"; comm -3 /tmp/g38-$n-22.txt /tmp/g38-$n-38.txt | sed -n 1,80p; done
echo ALLDONE
