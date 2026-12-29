import { spawn } from "node:child_process";
import { join } from "node:path";

import { run } from "./run.ts";
import { saveArenas } from "./save-arenas.ts";

/** Builds the game and serves it on this computer just as a release does. Words after it go to `wrangler dev`. */
run("pnpm", ["--filter", "@rookmarch/client", "build"]);
const words = ["dev", ...saveArenas(), ...process.argv.slice(2)];
const server = spawn("wrangler", words, { cwd: join(import.meta.dirname, ".."), stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
