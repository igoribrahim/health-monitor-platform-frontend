// Fail before listening; Next instrumentation alone can initialize lazily.
import { validateRuntime } from "./runtime-config.mjs";
validateRuntime();
await import("./server.js");
