#!/usr/bin/env bash
# Checks a deployed site from the outside. What each failure means: docs/DEPLOYMENT.md →
# "Check a deploy". About 20 small requests; nothing is stored or emailed.
#
# Usage: scripts/verify-deploy.sh <url> [--analytics] [--production]
#   --analytics    the deploy was built with Plausible switched on
#   --production   also check what only holds on the real domain
# Needs Node.js and `npm ci`. On Windows, run it in Git Bash.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 2

url="" analytics="" production=""
for arg in "$@"; do
  case "$arg" in
    --analytics) analytics="--analytics" ;;
    --production) production=1 ;;
    http://* | https://*) url="${arg%/}" ;;
    *) url="" && break ;;
  esac
done
if [ -z "$url" ]; then
  echo "Usage: scripts/verify-deploy.sh <url> [--analytics] [--production]" >&2
  exit 2
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failures=0

pass() { echo "  ok    $1"; }
fail() { echo "  FAIL  $1" && failures=$((failures + 1)); }
check() { if [ "$2" = "$3" ]; then pass "$1"; else fail "$1: expected '$3', got '$2'"; fi; }

# Fetches a path and sets $status; headers and body go to files.
fetch() {
  local path=$1 && shift
  status=$(curl -sS --max-time 30 -D "$work/headers" -o "$work/body" -w '%{http_code}' "$@" "$url$path") ||
    status="no answer"
}
header_count() { grep -ci "^$1:" "$work/headers"; }
header() { grep -i "^$1:" "$work/headers" | tail -n 1 | cut -d: -f2- | sed 's/^ *//' | tr -d '\r'; }
body_has() { if grep -q "$2" "$work/body"; then pass "$1"; else fail "$1"; fi; }

node scripts/expected-headers.mjs $analytics | tr -d '\r' >"$work/expected"
if [ ! -s "$work/expected" ]; then
  echo "Could not read the expected headers. Run npm ci first." >&2
  exit 2
fi
check_security_headers() {
  local name value count
  while IFS=$'\t' read -r name value; do
    count=$(header_count "$name")
    if [ "$count" != 1 ]; then
      fail "$1: $name is sent $count times instead of once"
    else
      check "$1: $name" "$(header "$name")" "$value"
    fi
  done <"$work/expected"
}

# curl reports the reason itself.
curl -sS --max-time 30 -o /dev/null "$url/" || exit 2

echo "Pages of $url"
for path in / /privacy /terms; do
  fetch "$path" # The first visit after a deploy fills the cache.
  fetch "$path"
  check "$path: status" "$status" 200
  check_security_headers "$path"
  # On Netlify, "Next.js"; hit alone means that a function ran, which costs credits. Only the
  # two Netlify caches are free of that. `next start` uses x-nextjs-cache instead.
  cache="$(grep -i "^cache-status:" "$work/headers" | cut -d: -f2- | tr -d "\r" | tr "\n" ",")"
  if echo "$cache" | grep -qE "Netlify (Edge|Durable)"; then
    hit="Netlify (Edge|Durable)\"; *hit"
  else
    cache="$cache $(header x-nextjs-cache)"
    hit="Next.js\"; *hit|HIT"
  fi
  if echo "$cache" | grep -qE "$hit"; then
    pass "$path: served from a cache"
  else
    fail "$path: not served from a cache (${cache:-no cache header})"
  fi
done

echo "Static files"
fetch /
asset=$(grep -oE '/_next/static/[^"\\?]+\.js' "$work/body" | head -n 1)
fetch "$asset"
check "script: status" "$status" 200
case "$(header cache-control)" in
  *max-age=31536000*immutable*) pass "script: cached for a year" ;;
  *) fail "script: cache-control is '$(header cache-control)'" ;;
esac
fetch /robots.txt
check "robots.txt: status" "$status" 200
body_has "robots.txt: names the sitemap" "^Sitemap: .*/sitemap.xml"
body_has "robots.txt: blocks /api/" "^Disallow: /api/"
fetch /sitemap.xml
check "sitemap.xml: status" "$status" 200
body_has "sitemap.xml: lists the Privacy Policy" "/privacy</loc>"
fetch /opengraph-image
check "social image: status" "$status" 200

echo "404 page"
fetch /this-page-does-not-exist
check "status" "$status" 404
check_security_headers "404"
body_has "is our own page" 'href="/#contact"'

echo "API"
fetch /api/inquiry
check "inquiry: refuses GET" "$status" 405
json=(-X POST -H "Content-Type: application/json")
fetch /api/inquiry "${json[@]}" -d '{'
check "inquiry: refuses broken JSON" "$status" 400
fetch /api/inquiry "${json[@]}" -d '{"fullName":"A"}'
check "inquiry: refuses missing fields" "$status" 400
body_has "inquiry: names the wrong fields" '"code":"validation_failed"'
check "inquiry: is not cached" "$(header cache-control)" "no-store"
fetch /api/cron/keepalive
check "daily job: refuses a call without the secret" "$status" 401
fetch /api/cron/keepalive -H "Authorization: Bearer undefined"
check "daily job: refuses a wrong secret" "$status" 401

if [ -n "$production" ]; then
  echo "Production only"
  host=${url#https://}
  redirect=$(curl -sS --max-time 30 -o /dev/null -w '%{http_code} %{redirect_url}' "http://$host/")
  check "HTTP redirects to HTTPS" "$redirect" "301 https://$host/"
  redirect=$(curl -sS --max-time 30 -o /dev/null -w '%{http_code} %{redirect_url}' "https://www.$host/")
  check "www redirects to the main domain" "$redirect" "301 https://$host/"
  fetch /
  check "search engines are allowed (no X-Robots-Tag)" "$(header x-robots-tag)" ""
  if grep -qiE '<meta name="robots"[^>]*noindex' "$work/body"; then
    fail "the home page has noindex"
  else
    pass "the home page has no noindex"
  fi
  body_has "canonical address is this domain" "<link rel=\"canonical\" href=\"$url/\?\""
  # Cloudflare's public test keys let every bot through.
  found=""
  for script in $(grep -oE '/_next/static/[^"\\?]+\.js' "$work/body" | sort -u); do
    curl -sS --max-time 30 "$url$script" | grep -qE '[123]x0{20}[A-F0-9]{2}' && found=1
  done
  grep -qE '[123]x0{20}[A-F0-9]{2}' "$work/body" && found=1
  if [ -n "$found" ]; then fail "built with a Turnstile TEST key"; else pass "no Turnstile test key"; fi
fi

echo
if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed."
  exit 1
fi
echo "All checks passed."
