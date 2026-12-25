#!/bin/sh
# Smoke test: every note has a title line and the index lists every note.
pass=0; fail=0
for f in notes/*.md; do
  if head -1 "$f" | grep -q '^# '; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $f: no title"; fi
  if grep -q "$(basename "$f")" notes/INDEX; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $f: not in INDEX"; fi
done
echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
