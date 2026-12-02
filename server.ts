/**
 * Runtime entry of the deployed service (built to dist/server.mjs).
 *
 * Composer hands us everything through the service declaration, so this file
 * bridges those values into the process environment the relay in app.js reads,
 * takes the platform's keep-awake, and only then boots the relay.
 */
import fs from "node:fs";
import proxy from "./service.ts";
import { startProbe } from "./probe.ts";

type Cfg = Record<string, string | undefined>;

let cfg: Cfg = {};
try {
  cfg = (proxy.input() ?? {}) as Cfg;
} catch (err) {
  console.log("[boot] service.input() unavailable:", (err as Error).message);
}

const text = (key: string): string | undefined => {
  const v = cfg[key];
  return typeof v === "string" && v.length > 0 ? v : undefined;
};

if (text("UUID")) process.env.UUID = text("UUID");
if (text("XPATH")) process.env.XPATH = text("XPATH");
if (text("SUB_PATH")) process.env.SUB_PATH = text("SUB_PATH");
if (text("NAME")) process.env.NAME = text("NAME");
if (text("DOMAIN")) process.env.DOMAIN = text("DOMAIN");
if (text("LOG_LEVEL")) process.env.LOG_LEVEL = text("LOG_LEVEL");

startProbe({
  server: text("NZ_SERVER"),
  secret: text("NZ_CLIENT_SECRET"),
  uuid: text("NZ_UUID"),
});

let port = Number(process.env.PORT ?? 0);
if (!Number.isFinite(port) || port <= 0) {
  try {
    port = proxy.port();
  } catch (err) {
    console.log("[boot] service.port() unavailable:", (err as Error).message);
    port = 3000;
  }
}
process.env.PORT = String(port);

/** No /bin/sh inside the platform sandbox: never let app.js shell out. */
process.env.NO_SHELL = "1";

try {
  fs.writeFileSync("/uk/libukp/scale_to_zero_disable", "+");
  console.log("[keep-awake] acquired: instance will not scale to zero");
} catch (err) {
  console.log("[keep-awake] not available here:", (err as Error).message);
}

console.log(`[boot] starting xhttp relay on port ${port}`);
// @ts-ignore - plain CommonJS app, bundled by bun
await import("./app.js");
