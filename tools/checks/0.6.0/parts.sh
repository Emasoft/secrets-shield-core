#!/bin/bash
# bash parts.sh <root> <tag> : the whole test suite in 4 parts at the same time, patterns.test.ts alone in one of them
root=$1; tag=$2; cd "$root" || exit 2
out=$(mktemp -d)
files=(); for f in core/tests/*.test.ts scan/tests/*.test.ts; do [ "$f" = core/tests/patterns.test.ts ] || files+=("./$f"); done
p0=(./core/tests/patterns.test.ts); p1=(); p2=(); p3=(); i=0
for f in "${files[@]}"; do case $((i % 3)) in 0) p1+=("$f");; 1) p2+=("$f");; 2) p3+=("$f");; esac; i=$((i+1)); done
bun test "${p0[@]}" > "$out"/part-$tag-0.txt 2>&1 & bun test "${p1[@]}" > "$out"/part-$tag-1.txt 2>&1 & bun test "${p2[@]}" > "$out"/part-$tag-2.txt 2>&1 & bun test "${p3[@]}" > "$out"/part-$tag-3.txt 2>&1 & wait
for k in 0 1 2 3; do echo "part $k"; grep -E "^\(fail\)|^ *[0-9]+ (pass|fail)|^Ran " "$out"/part-$tag-$k.txt; done
