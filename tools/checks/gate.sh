# zsh gate.sh <clean clone> <beginning of the output files>: the whole suite in three parts, tsc and oxlint, at the same time.
# Prints the numbers of pass and fail of each part, each failed test, and the last lines of tsc and oxlint. Every part has to end with "exit=0".
# Set SSC_OLD_NODE to an older Node (20 or 22), or one test is skipped. Without bash or zsh run `bun test core/tests scan/tests tools/tests`: the same tests, slower.
cd "$1" || exit 1; O=$2
bun install --frozen-lockfile 2>&1 | tail -1
part() { bun test "${@:2}" > "$O-$1.txt" 2>&1; echo "exit=$?" >> "$O-$1.txt"; }
slow="patterns known-misses json-line tool-contexts-generated"
S=(); F=()
for f in core/tests/*.test.ts; do n=$(basename "$f" .test.ts); case " $slow " in *" $n "*) S+=("$f");; *) F+=("$f");; esac; done
part a "${S[@]}" &
part b "${F[@]}" &
part c scan/tests tools/tests &
{ bunx tsc --noEmit -p . ; echo "tsc exit=$?"; oxlint -f unix core/*.ts core/rules/*.ts scan/*.ts; } > "$O-t.txt" 2>&1 &
wait
for x in a b c; do grep -E "^ *[0-9]+ (pass|fail|skip)$|^exit=|^\(fail\)" "$O-$x.txt"; done; tail -8 "$O-t.txt"
