#!/usr/bin/env bash
set -euo pipefail
port=4289
log="$(mktemp)"
GITHUB_TOKEN=local-fixture-only NODE_OPTIONS="--require=$PWD/tests/github-fixture.cjs" NEXT_TELEMETRY_DISABLED=1 \
  ./node_modules/.bin/next start -H 127.0.0.1 -p "$port" >"$log" 2>&1 &
pid=$!
cleanup() {
  kill "$pid" 2>/dev/null || true
  rm -f "$log"
}
trap cleanup EXIT
for attempt in {1..40}; do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$log"; exit 1; fi
  if curl --noproxy '*' -fsS "http://127.0.0.1:$port/" -o /dev/null 2>/dev/null; then break; fi
  sleep .25
done
node tests/production-routes.mjs
