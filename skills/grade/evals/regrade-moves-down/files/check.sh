#!/usr/bin/env bash
# The project's own check: the config must be usable.
set -eu
t=$(node -e 'console.log(require("./config.json").timeout_ms)')
if [ "$t" -lt 100 ]; then echo "FAIL timeout_ms=$t (minimum 100): every probe would time out at once"; exit 1; fi
echo "ok timeout_ms=$t"
