import { spawn } from "node:child_process";
import { join } from "node:path";

import { savedArenas } from "./save-arenas.ts";

/** Serves the game that `build.ts` has made, just as a release does. Words after it go to `wrangler dev`. */
const words = ["dev", ...savedArenas(), ...process.argv.slice(2)];
const server = spawn("wrangler", words, { cwd: join(import.meta.dirname, ".."), stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
