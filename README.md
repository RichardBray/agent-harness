# agent-harness

Strict checks wired into Claude Code hooks, so the agent gets its mistakes back as errors and has to fix them.

```sh
cd my-project
~/agent-harness/bin/harness init   # detects presets per folder, or: init <preset>
~/agent-harness/bin/harness baseline   # existing codebase: block only new issues
~/agent-harness/bin/harness list
```

| Preset | Applies to | After each edit | Before the agent stops |
|---|---|---|---|
| typescript | `tsconfig.json` at root | tsrs LSP, oxfmt, oxlint | `bun run typecheck` (or `tsrs`), oxlint, fallow (unused + duplicated code), exact pins + `bun.lock` |
| react | packages depending on `react` | react-hooks and a11y rules | Open Graph tags |
| astro | `astro.config.*` | | Open Graph tags |
| rust | each `Cargo.toml` | rust-analyzer LSP, `cargo fmt`, clippy | `cargo fmt --check`, clippy, `cargo test`, `cargo deny` |

Every project also gets:
- a hook that blocks npm/npx/yarn/pnpm (use Bun)
- after `gh pr create`, a prompt to review the PR with one reviewer in priority order (Codex, then Grok when Codex isn't installed, signed in or working, then a Claude subagent) for bugs, repeated code, data structures over branching, modularity, style tokens and performance; to check each finding before fixing it, and to review the fixes again, three rounds at most for something big and two for a small change; and, when the project has a `PLAN.md`, to review the plan against what was built
- a `## Testing` section in `CLAUDE.md`: few tests, mostly end-to-end

Open Graph tags (`og:title`, `og:description`, `og:image`) are required for Astro sites and for React packages with a `wrangler.*` or `vercel.json`.

TypeScript is checked with [tsrs](https://github.com/oxc-project/tsrs), the Rust port of the TypeScript 7 compiler (a drop-in for `tsc`). A project's own `typecheck` script wins, so use `tsrs -b` or `tsrs --noEmit` there too.

Rust: clippy runs pedantic and bans `unwrap`/`expect`/`dbg!`/`todo!` outside tests. Cargo calls unset `RUSTUP_TOOLCHAIN` so `rust-toolchain.toml` wins.

Existing codebase with lots of failures? Run `harness baseline`: the stop check then only blocks on new issues, while per-edit lint still flags every issue in files the agent touches, so old ones get fixed as files are edited. Re-run it to shrink the baseline.

`init` copies hooks, configs and `.harness/harness.json` (the commands the hooks run), skips files that exist, and prints install commands. Review and commit them; each project adds its own rules from there.

## Audit a codebase

`skills/code-audit` is a skill for going through a whole project: measure speed, CPU and memory, read everything, fix what the numbers and the reading turn up, prove nothing else changed, and measure again. Install it once, then ask for a code audit or type `/code-audit`:

```sh
mkdir -p ~/.claude/skills
ln -s ~/agent-harness/skills/code-audit ~/.claude/skills/code-audit
```

## Start a 3D iPad game

```sh
~/agent-harness/bin/harness new ipad-game space-cafe "Space Cafe" com.example.spacecafe ABCDE12345
```

The last value is your Apple team ID. You get a three.js game in TypeScript, wrapped with Capacitor: boxes you can drag that swell, lean and settle, game rules kept apart from drawing, browser tests in WebKit and Chrome, GitHub checks, and the hooks above. It's ready for the App Store too: Game Mode, a privacy manifest and policy, a grown-ups' page behind a sum, and drafts of the store and support pages. Bun 1.5 does the bundling, type checks, lint and formatting, pinned with [mise](https://mise.jdx.dev).

- `bun run dev`: play it in the browser, with live reload
- `bun run ipad --simulator`, or `bun run ipad` for a connected iPad (`bun run ipad "Ada's iPad"` when there are several)
- `bun run release 0.1.0`: cut a version
- `bun run store`: make the App Store build and open it in Xcode, without sending anything

`skills/ipad-game` is a skill with what we learned making one: what slows an iPad down, how small children really use the screen, which tests to trust, and what it takes to finish one, sell it and get it into the App Store. It helps with games that already exist, too:

```sh
mkdir -p ~/.claude/skills
ln -s ~/agent-harness/skills/ipad-game ~/.claude/skills/ipad-game
```

Test: `tests/run.sh`, and `tests/new.sh` for the game template. Requires `bun`, `cargo` and `jq`.
