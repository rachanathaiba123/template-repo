#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

tmp_file="$(mktemp)"
trap 'rm -f "$tmp_file"' EXIT

supabase gen types typescript --schema public >"$tmp_file"

if ! diff -u src/lib/db/types.ts "$tmp_file"; then
  echo "Generated Supabase types are out of date. Run 'pnpm db:types' and commit the result." >&2
  exit 1
fi
