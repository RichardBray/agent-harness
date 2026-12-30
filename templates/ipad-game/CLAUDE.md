## Language
TypeScript only, never JavaScript: game code, configs (`capacitor.config.ts`), tests and scripts (run with Bun). No `.js`, `.mjs`, `.cjs` or `.jsx` files, and no inline scripts in HTML. Exceptions: `.harness/rules.mjs`, which agent-harness installs, and build output.

## Tooling
Bun 1.5.0 is pinned in `mise.toml` and does the bundling, dev server, type checks, lint and formatting: no Vite, oxlint or Prettier. If `bun --version` isn't 1.5.0, use `mise exec -- bun`.

## Pull requests
Every pull request is reviewed by another model before it is merged: `codex review -c model="gpt-6.2-sol" --base main`. Drop what doesn't hold up, fix what does and review again, within these limits:
- At most three rounds for something big, and two for a small change. Stop sooner if a round finds nothing real.
- After the last round, fix only what a player would notice, or what is a security hole, crashes, loses something saved or slows the game down. Those fixes get every test but no other review. Put the rest under "Small things for later" in `docs/PLAN.md`.
- If two rounds complain about the same part and it still needs fixing by these rules, redo that part properly instead of patching it again.

## Architecture
- Game rules live in `src/sim` and never import three.js. They advance in fixed steps from recorded input, so a test can replay a session exactly.
- Every animation setting (springs, squash, tilt) lives in `src/sim/feel.ts`.
- WebKit is the target browser. Chrome is a second check.

## Speed
- Budget for the fullest scene: 100 draw calls, 100k triangles, 10 MB to download. Go over only when a real iPad still keeps up.
- No live shadows: they draw the scene again. Paint soft shade into the models instead.
- The simulator can't show speed, touch or battery use. Only a real iPad can.
