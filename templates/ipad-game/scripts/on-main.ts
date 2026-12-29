import { $ } from "bun";
import { fail } from "./say.ts";

/** Stops unless this is main, with nothing unsaved, exactly as it is on GitHub. */
export async function mustBeOnMain() {
  const branch = (await $`git branch --show-current`.text()).trim();
  if (branch !== "main") fail(`must be on main (currently on ${branch})`);
  const changes = (await $`git status --porcelain`.text()).trim();
  if (changes !== "") fail(`working tree not clean:\n${changes}`);
  await $`git fetch --tags origin main:refs/remotes/origin/main`;
  if ((await $`git rev-parse HEAD`.text()) !== (await $`git rev-parse origin/main`.text())) {
    fail("main differs from GitHub's main: pull, or push through a pull request first");
  }
}
