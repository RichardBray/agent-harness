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
  if (state !== "Booted") await $`xcrun simctl bootstatus ${id} -b`.quiet();
  return { id, name };
}

// "disconnected" often only means idle, so those still count, but after any that are connected.
const REACHABLE_IPADS = `.result.devices | sort_by(.connectionProperties.tunnelState != "connected") | .[]
  | select(.hardwareProperties.deviceType == "iPad" and .hardwareProperties.reality != "simulated")
  | select(.connectionProperties.pairingState == "paired" and .connectionProperties.tunnelState != "unavailable")
  | [.hardwareProperties.udid, .deviceProperties.name] | @tsv`;

async function findIpad(): Promise<Device> {
  const list = `${DERIVED}/devices.json`;
  await $`mkdir -p ${DERIVED}`;
  await $`xcrun devicectl list devices --json-output ${list}`.quiet();
  const ipads = await $`jq -r ${REACHABLE_IPADS} ${list}`.text();
  const [id, name] = (ipads.split("\n")[0] ?? "").split("\t");
  if (id === undefined || id === "" || name === undefined) {
    return fail("No iPad found. Connect it by cable, unlock it and tap Trust.");
  }
  return { id, name };
}

const device = simulator ? await findSimulator() : await findIpad();
say(`Installing on ${device.name}`);

await $`bun run build`;
await $`bunx cap sync ios`;
const kind = simulator ? "iphonesimulator" : "iphoneos";
const signing = simulator
  ? []
  : ["-allowProvisioningUpdates", "-allowProvisioningDeviceRegistration", `DEVELOPMENT_TEAM=${TEAM}`];
await $`xcodebuild -quiet -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination ${`id=${device.id}`} -derivedDataPath ${DERIVED} ${signing} build`;

const app = `${DERIVED}/Build/Products/Debug-${kind}/App.app`;
if (simulator) {
  // Xcode 27 renamed Simulator to Device Hub.
  await $`open -b com.apple.iphonesimulator || open -a DeviceHub`.quiet().nothrow();
  await $`xcrun simctl install ${device.id} ${app}`;
  await $`xcrun simctl launch ${device.id} ${config.appId}`;
} else {
  await $`xcrun devicectl device install app --device ${device.id} ${app}`;
  await $`xcrun devicectl device process launch --device ${device.id} ${config.appId}`;
}
say(`__TITLE__ is open on ${device.name}`);
