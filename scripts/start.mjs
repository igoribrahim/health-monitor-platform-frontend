// Use the generated standalone server, including local static assets.
import { cp } from "node:fs/promises";
import { validateRuntime } from "../src/lib/runtime-config.mjs";
validateRuntime();
await cp(new URL("../.next/static",import.meta.url),new URL("../.next/standalone/.next/static",import.meta.url),{recursive:true,force:true});
process.env.HOSTNAME="127.0.0.1";
await import("../.next/standalone/server.js");
