#!/usr/bin/env bash
# Makes a game from the template and checks it works out of the box.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cd "$work"
fail=0
check() { if "${@:2}" >out.txt 2>&1; then echo "ok   ipad-game: $1"; else echo "FAIL ipad-game: $1"; tail -15 out.txt; fail=1; fi; }
rejects() { if "${@:2}" >out.txt 2>&1; then echo "FAIL ipad-game: $1"; fail=1; else echo "ok   ipad-game: $1"; fi; }
new() { "$root/bin/harness" new ipad-game "$@"; }

rejects "refuses a template outside templates/" "$root/bin/harness" new ../presets space-cafe "Space Cafe" com.example.spacecafe ABCDE12345
rejects "refuses a missing team" new space-cafe "Space Cafe" com.example.spacecafe
rejects "refuses an unsafe title" new space-cafe 'Space "Cafe"' com.example.spacecafe ABCDE12345
check "creates the project" new space-cafe "Space Cafe" com.example.spacecafe ABCDE12345
rejects "refuses an existing folder" new space-cafe "Space Cafe" com.example.spacecafe ABCDE12345
rejects "fills in every placeholder" grep -rnE '__(SLUG|TITLE|APP_ID|TEAM)__' space-cafe

broken=$(mktemp -d); printf '#!/bin/sh\nexit 1\n' > "$broken/jq"; chmod +x "$broken/jq"
rejects "fails when setup fails" env PATH="$broken:$PATH" "$root/bin/harness" new ipad-game broken-cafe "Broken Cafe" com.example.broken ABCDE12345
rm -rf "$broken"
check "leaves nothing behind when setup fails" test -z "$(ls -d broken-cafe* 2>/dev/null)"

cd space-cafe
plist() { [[ $(plutil -extract "$2" raw "$1") == "$3" ]]; }
if command -v plutil >/dev/null; then
  check "is a game with Game Mode" plist ios/App/App/Info.plist LSSupportsGameMode true
  check "has a privacy manifest" plutil -lint ios/App/App/PrivacyInfo.xcprivacy
fi
mise trust -q
b() { mise exec -- bun "$@"; }
check "installs" b install
shop() { cp "$root"/skills/ipad-game/selling/{store,shop}.ts src/view/ && b run typecheck && b lint --no-script --type-aware --deny-warnings src/view/store.ts src/view/shop.ts; local code=$?; rm -f src/view/{store,shop}.ts; return $code; }
check "the shop from the skill fits in" shop
unfinished() { local out; ! out=$(b run store 2>&1) && [[ $out == *"privacy.html isn't finished"* ]]; }
check "makes no store build while the privacy policy has gaps" unfinished
check "installs browsers" b x playwright install webkit chromium
checks() { CLAUDE_PROJECT_DIR=$PWD .harness/hooks/check-all.sh; }
webkit() { TEST_BROWSER=webkit b run test; }
chromium() { TEST_BROWSER=chromium b run test; }
(check() { local log; log=$(mktemp); if "${@:2}" >"$log" 2>&1; then echo "ok   ipad-game: $1"; else echo "FAIL ipad-game: $1"; tail -15 "$log"; exit 1; fi; }
  check "checks pass" checks & a=$!
  check "webkit tests pass" webkit & b=$!
  check "chrome tests pass" chromium & c=$!
  failed=0; for pid in $a $b $c; do wait "$pid" || failed=1; done; exit $failed) || fail=1
exit $fail
