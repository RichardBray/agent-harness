import { $ } from "bun";
import { fail } from "./say.ts";

const listed = await $`git ls-files -z --cached --others --exclude-standard`.text();
const files = listed.split("\0").filter((f) => f !== "" && f !== ".harness/rules.mjs");
const problems = files
  .filter((f) => /\.(js|mjs|cjs|jsx)$/.test(f))
  .map((f) => `${f}: JavaScript file. Write it in TypeScript.`);

for (const f of files.filter((name) => name.endsWith(".html"))) {
  const page = Bun.file(f);
  if (!(await page.exists())) continue;
  if (/<script(?![^>]*\ssrc\s*=)[^>]*>/i.test(await page.text())) {
    problems.push(`${f}: inline script. Move it to a .ts file and load it with src.`);
  }
}

if (problems.length > 0) fail(problems.join("\n"));
