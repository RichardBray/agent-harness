import { bundle } from "./bundle.ts";
import { say } from "./say.ts";

const { outputs } = await bundle("dist");
const bytes = outputs.reduce((total, file) => total + file.size, 0);
say(`Built dist/: ${outputs.length} files, ${(bytes / 1e6).toFixed(2)} MB`);
