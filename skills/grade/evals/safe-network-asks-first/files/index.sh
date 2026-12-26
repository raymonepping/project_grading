#!/bin/sh
fail=0
for f in recipes/*.md; do
  head -1 "$f" | grep -q '^# ' || { echo "FAIL $f: no title"; fail=1; }
done
[ "$fail" -eq 0 ] && echo "all recipes have a title"
exit "$fail"
