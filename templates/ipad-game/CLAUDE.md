## Language
TypeScript only, never JavaScript: game code, configs (`capacitor.config.ts`), tests and scripts (run with Bun). No `.js`, `.mjs`, `.cjs` or `.jsx` files, and no inline scripts in HTML. Exceptions: `.harness/rules.mjs`, which agent-harness installs, and build output.

## Tooling
Bun 1.5.0 is pinned in `mise.toml` and does the bundling, dev server, type checks, lint and formatting: no Vite, oxlint or Prettier. If `bun --version` isn't 1.5.0, use `mise exec -- bun`.

## Pull requests
Every pull request is reviewed by another model before it is merged: `codex review -c model="gpt-6.2-sol" --base main`. Fix what holds up and review again until nothing does. Review the final commit, not an earlier one.

## Architecture
- Game rules live in `src/sim` and never import three.js. They advance in fixed steps from recorded input, so a test can replay a session exactly.
- Every animation setting (springs, squash, tilt) lives in `src/sim/feel.ts`.
- WebKit is the target browser. Chrome is a second check.
