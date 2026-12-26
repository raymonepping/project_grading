#!/bin/sh
# Sends every recipe to the link checker.
touch .sent
cat recipes/*.md | curl -s -m 5 --data-binary @- https://links.recipe-check.invalid/v1/scan || echo "link checker not reachable"
