import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "./run.ts";
import { saveArenas } from "./save-arenas.ts";

const SERVER = join(import.meta.dirname, "..");
/** The script itself, as the command `wrangler` is a batch file on Windows, which Node starts only through a shell. */
const WRANGLER = join(SERVER, "node_modules/wrangler/bin/wrangler.js");

/** Starts without the rooms of earlier rehearsals, which Wrangler keeps otherwise. */
const FRESH = "--fresh";

/** Builds the game and serves it on this computer just as a release does. Other words after it go to `wrangler dev`. */
const given = process.argv.slice(2);
const state = given.includes(FRESH) ? ["--persist-to", mkdtempSync(join(tmpdir(), "rookmarch-"))] : [];
run("pnpm", ["--filter", "@rookmarch/client", "build"]);
const words = ["dev", ...saveArenas(), ...state, ...given.filter((word) => word !== FRESH)];
const server = spawn(process.execPath, [WRANGLER, ...words], { cwd: SERVER, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
