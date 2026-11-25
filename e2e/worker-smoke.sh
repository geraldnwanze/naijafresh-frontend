#!/usr/bin/env bash
# Runs the built Cloudflare Worker locally and checks that a request carrying a
# cookie is served. Build first with `npm run build:worker`.
#
# `next start` (used by the Playwright tests) never runs the Cloudflare adapter,
# so only this catches a Worker that crashes on every signed-in request.
set -euo pipefail

port="${WORKER_SMOKE_PORT:-8799}"
base="http://127.0.0.1:${port}"
log="$(mktemp)"

WRANGLER_SEND_METRICS=false CI=1 npx wrangler dev --port "$port" --ip 127.0.0.1 >"$log" 2>&1 </dev/null &
worker=$!
trap 'kill "$worker" 2>/dev/null || true; rm -f "$log"' EXIT

for _ in $(seq 1 60); do
  curl -s -o /dev/null -m 5 "$base/login" && break
  sleep 1
done

failed=0
# Pages that render without the API, so the check does not depend on a backend.
for path in /login /cart; do
  status="$(curl -s -o /dev/null -m 60 -w '%{http_code}' -H 'Cookie: nf_token=smoke; other=1' "$base$path" || true)"
  echo "GET $path with a cookie -> $status"
  [ "$status" = "200" ] || failed=1
done

if [ "$failed" = "1" ]; then
  cat "$log"
fi

exit "$failed"
