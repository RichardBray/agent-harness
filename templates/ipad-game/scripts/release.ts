/** Cuts a version from a clean, up-to-date main: `bun run release 0.1.0` */
import { $ } from "bun";
import { fail, say } from "./say.ts";

const PROJECT = "ios/App/App.xcodeproj/project.pbxproj";

const version = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+$/.test(version)) fail("usage: bun run release <version>   (e.g. 0.1.0)");
const tag = `v${version}`;

const branch = (await $`git branch --show-current`.text()).trim();
if (branch !== "main") fail(`must be on main (currently on ${branch})`);
const changes = (await $`git status --porcelain`.text()).trim();
if (changes !== "") fail(`working tree not clean:\n${changes}`);
await $`git fetch --tags origin main:refs/remotes/origin/main`;
if ((await $`git rev-parse HEAD`.text()) !== (await $`git rev-parse origin/main`.text())) {
  fail("main differs from GitHub's main: pull, or push through a pull request first");
}
if ((await $`git tag --list ${tag}`.text()).trim() !== "") fail(`tag ${tag} already exists`);

await $`bun run check`;
await $`bun run test`.env({ ...process.env, TEST_BROWSER: undefined });

async function replaceIn(path: string, pattern: RegExp, replacement: string) {
  const before = await Bun.file(path).text();
  if (!pattern.test(before)) fail(`${path}: no version found to update`);
  await Bun.write(path, before.replaceAll(pattern, replacement));
}
await replaceIn("package.json", /^ {2}"version": "[^"]+"/gm, `  "version": "${version}"`);
await replaceIn(PROJECT, /MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`);

await $`git add package.json ${PROJECT}`;
// Where main only takes pull requests, the version is merged first and this just tags it.
const bumped = (await $`git diff --cached --quiet`.nothrow()).exitCode !== 0;
if (bumped) await $`git commit -m ${`chore(release): ${tag}`}`;
await $`git tag ${tag}`;
const push = await $`git push --atomic origin main ${tag}`.nothrow();
if (push.exitCode !== 0) {
  // A dropped connection can hide a push that worked.
  const remote = await $`git ls-remote origin refs/tags/${tag}`.nothrow();
  if (remote.exitCode !== 0)
    fail(`The push of ${tag} was interrupted. Look on GitHub: if the tag is there, it's released.`);
  const ours = (await $`git rev-parse ${tag}`.text()).trim();
  if (!remote.stdout.toString().startsWith(ours)) {
    await $`git tag -d ${tag}`;
    if (bumped) await $`git reset --keep HEAD~1`;
    if (remote.stdout.length > 0)
      fail(`${tag} was not released: somebody else released that version first. Choose another number.`);
    fail(
      `${tag} was not released: GitHub refused the push, so the release was undone here. If main moved, pull and try again. If main is protected, merge a pull request that sets this version, then try again.`,
    );
  }
}
say(`\nreleased ${tag}`);
