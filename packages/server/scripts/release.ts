import { spawnSync } from "node:child_process";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { join } from "node:path";

import { keepFormerFiles } from "@rookmarch/tools/hosting/former-files";

/**
 * Builds the game and puts it online, together with the files that pages of the last releases still ask for, and with
 * all maps worked out beforehand. With `--dry-run` nothing goes online.
 */
const SERVER = join(import.meta.dirname, "..");
const DIST = join(SERVER, "../client/dist");
const ORIGIN = "https://play.rookmarch.party";
const DEFINED = ["--define", "HAS_SAVED_ARENAS:true"];

// A slow connection takes longer than the quarter of a second that Node waits for each address.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

run("pnpm", ["--filter", "@rookmarch/client", "build"]);
await keepFormerFiles(ORIGIN, DIST);
run("pnpm", ["save-arenas"]);
run("wrangler", ["deploy", ...DEFINED, ...process.argv.slice(2)]);

function run(command: string, words: readonly string[]): void {
  const { status } = spawnSync(command, words, { cwd: SERVER, stdio: "inherit" });
  if (status !== 0) {
    throw new Error(`${command} ${words.join(" ")} has failed.`);
  }
}
