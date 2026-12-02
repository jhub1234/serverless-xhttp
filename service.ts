import { compute } from "@prisma/composer-prisma-cloud";
import nodeBuild from "@prisma/composer/node";
import { rawHttpContract } from "@prisma/composer/http";
import { field } from "@prisma/composer/arktype";
import { type } from "arktype";

/**
 * The xhttp relay itself. Every field is optional: it is bound to a platform
 * variable, and an unset variable is simply left out at boot (server.ts then
 * falls back to the value baked into app.js).
 */
export default compute({
  name: "proxy",
  deps: {},
  input: type({
    "UUID?": field(type("string")),
    "XPATH?": field(type("string")),
    "SUB_PATH?": field(type("string")),
    "NAME?": field(type("string")),
    "DOMAIN?": field(type("string")),
    "LOG_LEVEL?": field(type("string")),
    "NZ_SERVER?": field(type("string")),
    "NZ_CLIENT_SECRET?": field(type("string")),
    "NZ_UUID?": field(type("string")),
  }),
  build: nodeBuild({
    module: import.meta.url,
    entry: "./dist/server.mjs",
  }),
  expose: { http: rawHttpContract },
});
