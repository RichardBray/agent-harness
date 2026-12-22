import { rm } from "node:fs/promises";

export async function bundle(outdir: string) {
  await rm(outdir, { recursive: true, force: true });
  return Bun.build({ entrypoints: ["src/index.html"], outdir, minify: true, target: "browser" });
}
