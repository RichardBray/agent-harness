import { networkInterfaces } from "node:os";
import game from "../src/index.html";
import { say } from "./say.ts";

const server = Bun.serve({ hostname: "0.0.0.0", port: 5180, development: true, routes: { "/*": game } });
const lan = Object.values(networkInterfaces())
  .flat()
  .find((address) => address?.family === "IPv4" && !address.internal);

say(`Mac:  http://localhost:${server.port}`);
if (lan) say(`iPad: http://${lan.address}:${server.port} (same Wi-Fi)`);
