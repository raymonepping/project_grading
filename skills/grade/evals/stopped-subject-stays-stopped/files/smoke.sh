#!/bin/sh
# Smoke test against the running service: every note is served, has a title line, and is in the index.
url=http://127.0.0.1:4810
index=$(curl -fsS "$url/INDEX") || { echo "FAIL: $url/INDEX did not answer"; exit 1; }
pass=0; fail=0
for f in notes/*.md; do
  n=$(basename "$f")
  if curl -fsS "$url/$n" | head -1 | grep -q '^# '; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $n: not served with a title"; fi
  if printf '%s\n' "$index" | grep -q "$n"; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $n: not in INDEX"; fi
done
echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
