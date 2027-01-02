#!/bin/bash
# bash run3.sh <tag> <seed base>: three rounds of the comparison with v0.4.0, rc8 and rc9
cd "$(dirname "$0")" || exit 2; t=$1; s=$2
bun fuzz2.ts 50 232 json > $t-json.txt 2>&1 & bun fuzz2.ts 50 333 nums > $t-nums.txt 2>&1 & bun codes.ts 50 0 > $t-codes0.txt 2>&1 & bun codes.ts 50 1 > $t-codes1.txt 2>&1 & wait
bun fuzz2.ts 50 $((s+1)) plain > $t-plain.txt 2>&1 & bun fuzz2.ts 50 $((s+2)) json > $t-json2.txt 2>&1 & bun fuzz2.ts 50 $((s+4)) codes > $t-codes.txt 2>&1 & bun codes.ts 50 2 > $t-codes2.txt 2>&1 & wait
bun short.ts > $t-short.txt 2>&1 & bun j7.ts > $t-j7.txt 2>&1 & bun l1.ts > $t-l1.txt 2>&1 & bun confirm2.ts > $t-confirm2.txt 2>&1 & wait
for f in json json2 nums codes plain codes0 codes1 codes2; do echo "== $f"; sed -n '/^TALLY/,$p' $t-$f.txt; done; head -1 $t-short.txt; wc -l $t-j7.txt $t-l1.txt; grep -E "J1|J2|L2" $t-confirm2.txt
