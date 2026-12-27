#!/usr/bin/env bash
# Sum one column of a CSV file, skipping the header line.
file="$1"; col="$2"
if [ ! -f "$file" ]; then echo "no such file: $file"; exit 0; fi
tail -n +2 "$file" | cut -d, -f"$col" | paste -sd+ - | bc
