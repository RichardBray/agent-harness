/**
 * Builds the app, installs it and opens it: `bun run ipad` for the connected iPad,
 * `bun run ipad "Ada's iPad"` when there are several, `bun run ipad --simulator` for the iPad simulator.
 */
import { $ } from "bun";
import config from "../capacitor.config.ts";
import { fail, say } from "./say.ts";
import { signedBy } from "./team.ts";

const DERIVED = "build/ios";
const simulator = process.argv.includes("--simulator");
const wanted = process.argv.slice(2).find((word) => !word.startsWith("--"));

type Device = { id: string; name: string };

async function findSimulator(): Promise<Device> {
  const text = await $`xcrun simctl list devices available`.text();
  const found = /^\s+(iPad .+) \(([0-9A-F-]{36})\) \((\w+)\)/m.exec(text);
  const [, name, id, state] = found ?? [];
  if (name === undefined || id === undefined)
    return fail("No iPad simulator. Add one in Xcode > Settings > Components.");
  if (state !== "Booted") await $`xcrun simctl bootstatus ${id} -b`.quiet();
  return { id, name };
}

// "disconnected" often only means idle, so those still count.
const REACHABLE_IPADS = `.result.devices[]
  | select(.hardwareProperties.deviceType == "iPad" and .hardwareProperties.reality != "simulated")
  | select(.connectionProperties.pairingState == "paired" and .connectionProperties.tunnelState != "unavailable")
  | [.hardwareProperties.udid, .connectionProperties.tunnelState, .deviceProperties.name] | @tsv`;

async function findIpad(): Promise<Device> {
  const list = `${DERIVED}/devices.json`;
  await $`mkdir -p ${DERIVED}`;
  await $`xcrun devicectl list devices --json-output ${list}`.quiet();
  const lines = (await $`jq -r ${REACHABLE_IPADS} ${list}`.text()).split("\n");
  const ipads = lines.flatMap((line) => {
    const [id, state, name] = line.split("\t");
    return id === undefined || name === undefined ? [] : [{ id, name, isConnected: state === "connected" }];
  });
  if (ipads.length === 0) return fail("No iPad found. Connect it by cable, unlock it and tap Trust.");
  const names = ipads.map(({ id, name }) => `  ${name}: bun run ipad ${id}`).join("\n");
  if (wanted !== undefined) {
    const named = ipads.filter(({ id, name }) => name === wanted || id === wanted);
    return named.length === 1 && named[0]
      ? named[0]
      : fail(`${named.length} iPads are called "${wanted}". These can be reached:\n${names}`);
  }
  // Installing closes the game, so never guess whose iPad is meant.
  const connected = ipads.filter(({ isConnected }) => isConnected);
  const only = ipads.length === 1 ? ipads[0] : connected.length === 1 ? connected[0] : undefined;
  return only ?? fail(`There are several iPads. Say which:\n${names}`);
}

const device = simulator ? await findSimulator() : await findIpad();
say(`Installing on ${device.name}`);

await $`bun run build`;
await $`bunx cap sync ios`;
const kind = simulator ? "iphonesimulator" : "iphoneos";
const signing = simulator ? [] : ["-allowProvisioningDeviceRegistration", ...signedBy];
await $`xcodebuild -quiet -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination ${`id=${device.id}`} -derivedDataPath ${DERIVED} ${signing} build`;

const app = `${DERIVED}/Build/Products/Debug-${kind}/App.app`;
if (simulator) {
  // Xcode 27 renamed Simulator to Device Hub.
  await $`open -b com.apple.iphonesimulator || open -a DeviceHub`.quiet().nothrow();
  await $`xcrun simctl install ${device.id} ${app}`;
  await $`xcrun simctl launch ${device.id} ${config.appId}`;
} else {
  await $`xcrun devicectl device install app --device ${device.id} ${app}`;
  const opened = await $`xcrun devicectl device process launch --device ${device.id} ${config.appId}`
    .quiet()
    .nothrow();
  // A locked iPad has the new version, but can't open it.
  if (opened.exitCode !== 0)
    fail(`Installed on ${device.name}, but it didn't open. Unlock it and tap __TITLE__.`);
}
say(`__TITLE__ is open on ${device.name}`);
