import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { keepFormerFiles } from "@rookmarch/tools/hosting/former-files";

/** Builds the game and puts it online, together with the files that pages of the last releases still ask for. */
const SERVER = join(import.meta.dirname, "..");
const ORIGIN = "https://play.rookmarch.party";

run("pnpm", ["--filter", "@rookmarch/client", "build"]);
await keepFormerFiles(ORIGIN, join(SERVER, "../client/dist"));
run("wrangler", ["deploy"]);

function run(command: string, words: readonly string[]): void {
  const { status } = spawnSync(command, words, { cwd: SERVER, stdio: "inherit" });
  if (status !== 0) {
    throw new Error(`${command} ${words.join(" ")} has failed.`);
  }
}
