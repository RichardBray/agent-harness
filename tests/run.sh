#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
fail=0

for fx in "$root"/fixtures/*/; do
  stack=$(basename "$fx")
  dir=$(mktemp -d)
  cp -R "$fx." "$dir"
  cd "$dir"
  while read -r cmd; do bash -c "$cmd" >/dev/null 2>&1; done < <("$root/bin/harness" init | sed -n 's/^run: //p')

  ok() { echo "ok   $stack $1"; }
  bad() { echo "FAIL $stack $1"; fail=1; }
  lint() { echo "{\"tool_input\":{\"file_path\":\"$dir/$1\"}}" | CLAUDE_PROJECT_DIR=$dir .harness/hooks/lint-changed.sh 2>&1; }
  expect() {
    local want=$1 file=$2 needle=$3 out code=0
    out=$(lint "$file") || code=$?
    if [[ $code != "$want" || $out != *"$needle"* ]]; then
      bad "$file: exit $code, wanted $want with '$needle'"; echo "$out" | tail -8
    else
      ok "$file ${needle:+($needle)}"
    fi
  }
  formats() {
    lint "$1" >/dev/null || true
    if [[ $(cat "$1") == "$2" ]]; then ok "formats on edit"; else bad "did not format: $(cat "$1")"; fi
  }
  blocks() {
    local out code=0
    out=$(CLAUDE_PROJECT_DIR=$dir .harness/hooks/check-all.sh 2>&1) || code=$?
    if [[ $code == 2 && $out == *"$1"* ]]; then ok "check-all blocks ($1)"; else bad "check-all ($1): exit $code"; echo "$out" | tail -8; fi
  }
  passes() {
    local out
    if out=$(CLAUDE_PROJECT_DIR=$dir .harness/hooks/check-all.sh 2>&1); then ok "check-all passes clean"; else bad "check-all blocks clean project"; echo "$out" | tail -8; fi
  }

  if jq -e '.enabledPlugins // {} | length > 0' .claude/settings.json >/dev/null; then
    ok "lsp plugin enabled"
  else
    bad "lsp plugin not enabled"
  fi
  if grep -q 'end-to-end' CLAUDE.md; then ok "CLAUDE.md testing rule"; else bad "CLAUDE.md testing rule missing"; fi

  bunonly() { echo "{\"tool_input\":{\"command\":\"$1\"}}" | .harness/hooks/bun-only.sh >/dev/null 2>&1; }
  for c in "npm install x" "cd a && npx foo" "yarn add x"; do
    if bunonly "$c"; then bad "bun-only allowed: $c"; else ok "bun-only blocks: $c"; fi
  done
  for c in "bun add x" "grep npm README.md" "bunx oxlint ."; do
    if bunonly "$c"; then ok "bun-only allows: $c"; else bad "bun-only blocked: $c"; fi
  done

  prreview() { echo "{\"tool_input\":{\"command\":\"$1\"}}" | .harness/hooks/pr-review.sh 2>&1; }
  if out=$(prreview "gh pr create --fill"); then bad "pr-review silent on gh pr create"; elif [[ $out == *'codex review -c model="gpt-6.2-sol"'* ]]; then ok "pr-review asks for review"; else bad "pr-review message"; fi
  if prreview "gh pr view" >/dev/null; then ok "pr-review ignores other gh"; else bad "pr-review fired on gh pr view"; fi
  if [[ $out == *"1. Codex"*"2. Grok"*"3. A Claude subagent"* && $out == *"three rounds at most"*"Review again with the same reviewer"* ]]; then ok "pr-review: Codex, Grok, then a subagent, within limits"; else bad "pr-review reviewer order"; fi
  bare=$(mktemp -d); ln -s "$(command -v jq)" "$bare/jq"
  if [[ $(PATH=$bare:/usr/bin:/bin prreview "gh pr create" || true) == *"start with a Claude subagent"* ]]; then ok "pr-review: a subagent first when neither CLI is installed"; else bad "pr-review fallback"; fi
  if [[ $out == *"data structure"* && $out != *"Review PLAN.md"* ]]; then ok "pr-review: guidelines, no plan step without a plan"; else bad "pr-review without a plan"; fi
  echo "# plan" > PLAN.md
  out=$(prreview "gh pr create --fill") || true
  if [[ $out == *"3. Review PLAN.md"*"4. Review again"* ]]; then ok "pr-review asks for a plan review"; else bad "pr-review missed PLAN.md"; fi
  rm PLAN.md

  cp .harness/harness.json "$bare/harness.json"
  echo 'not json' > .harness/harness.json
  blocks "No checks ran"
  cp "$bare/harness.json" .harness/harness.json

  source "$root/tests/$stack.sh"

  cd "$root"
  rm -rf "$dir"
done

skill_ok() {
  SKILL="$1" NAME="$2" bun -e '
    const [, head] = (await Bun.file(process.env.SKILL).text()).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/) ?? [];
    const { name, description } = Bun.YAML.parse(head ?? "{}") ?? {};
    process.exit(name === process.env.NAME && typeof description === "string" && description.trim() ? 0 : 1);
  ' 2>/dev/null
}

for skill in "$root"/skills/*/; do
  name=$(basename "$skill")
  if skill_ok "$skill/SKILL.md" "$name"; then
    echo "ok   skill $name"
  else
    echo "FAIL skill $name: its front matter needs a name matching its folder, a description and a closing ---"; fail=1
  fi
done

exit $fail
