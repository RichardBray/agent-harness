/**
 * Builds the app, installs it and opens it: `bun run ipad` for the connected iPad,
 * `bun run ipad --simulator` for the iPad simulator.
 */
import { $ } from "bun";
import config from "../capacitor.config.ts";
import { fail, say } from "./say.ts";

const TEAM = "__TEAM__";
const DERIVED = "build/ios";
const simulator = process.argv.includes("--simulator");

type Device = { id: string; name: string };

async function findSimulator(): Promise<Device> {
  const text = await $`xcrun simctl list devices available`.text();
  const found = /^\s+(iPad .+) \(([0-9A-F-]{36})\) \((\w+)\)/m.exec(text);
  const [, name, id, state] = found ?? [];
  if (name === undefined || id === undefined)
    return fail("No iPad simulator. Add one in Xcode > Settings > Components.");
  if (state !== "Booted") await $`xcrun simctl boot ${id}`;
  return { id, name };
}

async function findIpad(): Promise<Device> {
  const text = await $`xcrun devicectl list devices`.text();
  const line = text
    .split("\n")
    .find((l) => /iPad/.test(l) && /\s{2,}(connected|available)\b/.test(l) && !/simulated/.test(l));
  const id = /[0-9A-F]{8}-[0-9A-F-]{16,27}/.exec(line ?? "")?.[0];
  if (line === undefined || id === undefined) {
    return fail("No iPad found. Connect it by cable, unlock it and tap Trust.");
  }
  return { id, name: line.split(/\s{2,}/)[0] ?? "iPad" };
}

const device = simulator ? await findSimulator() : await findIpad();
say(`Installing on ${device.name}`);

await $`bun run build`;
await $`bunx cap sync ios`;
const destination = simulator ? `id=${device.id}` : "generic/platform=iOS";
const kind = simulator ? "iphonesimulator" : "iphoneos";
const signing = simulator ? [] : ["-allowProvisioningUpdates", `DEVELOPMENT_TEAM=${TEAM}`];
await $`xcodebuild -quiet -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination ${destination} -derivedDataPath ${DERIVED} ${signing} build`;

const app = `${DERIVED}/Build/Products/Debug-${kind}/App.app`;
if (simulator) {
  await $`xcrun simctl install ${device.id} ${app}`;
  await $`xcrun simctl launch ${device.id} ${config.appId}`;
} else {
  await $`xcrun devicectl device install app --device ${device.id} ${app}`;
  await $`xcrun devicectl device process launch --device ${device.id} ${config.appId}`;
}
say(`__TITLE__ is open on ${device.name}`);
