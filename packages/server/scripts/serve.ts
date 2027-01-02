import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { savedArenas } from "./save-arenas.ts";

const SERVER = join(import.meta.dirname, "..");
/** The script itself, as the command `wrangler` is a batch file on Windows, which Node starts only through a shell. */
const WRANGLER = join(SERVER, "node_modules/wrangler/bin/wrangler.js");

/** Starts without the rooms of earlier times, which Wrangler keeps otherwise. */
const FRESH = "--fresh";

/** Serves the game that `build.ts` has made, just as a release does. Other words after it go to `wrangler dev`. */
const given = process.argv.slice(2);
const state = given.includes(FRESH) ? ["--persist-to", mkdtempSync(join(tmpdir(), "rookmarch-"))] : [];
const words = ["dev", ...savedArenas(), ...state, ...given.filter((word) => word !== FRESH)];
const server = spawn(process.execPath, [WRANGLER, ...words], { cwd: SERVER, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
