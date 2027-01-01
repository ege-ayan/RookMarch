import { spawn } from "node:child_process";
import { join } from "node:path";

import { run } from "./run.ts";
import { saveArenas } from "./save-arenas.ts";

const SERVER = join(import.meta.dirname, "..");
/** The script itself, as the command `wrangler` is a batch file on Windows, which Node starts only through a shell. */
const WRANGLER = join(SERVER, "node_modules/wrangler/bin/wrangler.js");

/** Builds the game and serves it on this computer just as a release does. Words after it go to `wrangler dev`. */
run("pnpm", ["--filter", "@rookmarch/client", "build"]);
const words = ["dev", ...saveArenas(), ...process.argv.slice(2)];
const server = spawn(process.execPath, [WRANGLER, ...words], { cwd: SERVER, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
