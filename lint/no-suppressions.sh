#!/usr/bin/env bash
# A rule is met, never silenced on the line it speaks about, so nothing in the code may switch a
# check off. A rule that cannot fit the code is discussed and settled in the linter's configuration.
cd "$(git rev-parse --show-toplevel)" || exit 1

silencers='(biome|oxlint|eslint|prettier|tslint)-(ignore|disable)|@ts-(ignore|expect-error|nocheck)|(v8|c8|istanbul) ignore'
found=$(git grep --untracked -nIE "$silencers" -- '*.ts' '*.tsx' '*.mts' '*.js' '*.mjs' '*.jsx' '*.css' '*.jsonc' \
  ':!**/worker-configuration.d.ts')
if [ -n "$found" ]; then
  echo "$found"
  echo "lint: a check is silenced above. Remove what it reports instead." >&2
  exit 1
fi
