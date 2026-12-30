/**
 * Makes the build for the App Store and opens it in Xcode: `bun run store`.
 * Nothing is sent until you press Distribute App there.
 * To send the same code a second time, number the try: `bun run store 1`, then 2 and so on.
 */
import { $ } from "bun";
import { mustBeOnMain } from "./on-main.ts";
import { fail, say } from "./say.ts";
import { signedBy } from "./team.ts";

for (const page of ["src/pages/privacy.html", "docs/store/support.html"]) {
  const blanks = (await Bun.file(page).text()).match(/\[FILL IN: [^\]]+\]/g);
  if (blanks) fail(`${page} isn't finished: ${blanks.join(", ")}`);
}
await mustBeOnMain();
if ((await $`git rev-parse --is-shallow-repository`.text()).trim() === "true")
  fail("This copy of the project has only part of its history, which the build number is counted from.");
// Apple wants a higher number every time, and main only ever grows.
const count = (await $`git rev-list --count HEAD`.text()).trim();
const again = process.argv[2];
if (again !== undefined && !/^[1-9]\d?$/.test(again)) fail("usage: bun run store [1 to 99]");
// 123.1 comes after 123, and still before the 124 of the next commit.
const build = again === undefined ? count : `${count}.${again}`;
const archive = `build/store/__SLUG__-${build}.xcarchive`;

await $`bun run build`;
await $`bunx cap sync ios`;
await $`xcodebuild -quiet -project ios/App/App.xcodeproj -scheme App -configuration Release -destination generic/platform=iOS -archivePath ${archive} CURRENT_PROJECT_VERSION=${build} ${signedBy} archive`;
await $`open ${archive}`;
say(`Build ${build} is open in Xcode. Press Distribute App, then App Store Connect.`);
