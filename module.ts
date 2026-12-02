import { appRoot } from "@prisma/composer";
import { publicUrl, variable } from "@prisma/composer-prisma-cloud";
import proxy from "./service.ts";

/**
 * Root of the app. One compute service (the xhttp relay) reachable at the
 * platform-assigned prisma.build hostname. The values the relay needs come
 * from platform variables: set them with
 *   prisma project env add 'UUID=...' --role production
 * Anything left unset falls back to the defaults inside app.js.
 */
export default appRoot("nodexhttp", ({ provision }) => {
  const svc = provision(proxy, {
    input: {
      UUID: provision(variable({ name: "UUID" })),
      XPATH: provision(variable({ name: "XPATH" })),
      SUB_PATH: provision(variable({ name: "SUB_PATH" })),
      NAME: provision(variable({ name: "NAME" })),
      DOMAIN: provision(variable({ name: "DOMAIN" })),
      LOG_LEVEL: provision(variable({ name: "LOG_LEVEL" })),
      NZ_SERVER: provision(variable({ name: "NZ_SERVER" })),
      NZ_CLIENT_SECRET: provision(variable({ name: "NZ_CLIENT_SECRET" })),
      NZ_UUID: provision(variable({ name: "NZ_UUID" })),
    },
  });

  provision(
    publicUrl({
      id: "edge",
      url: publicUrl.prismaBuild(),
      target: svc.http,
    }),
  );
});
