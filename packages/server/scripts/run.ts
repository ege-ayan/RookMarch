import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SERVER = join(import.meta.dirname, "..");

/** Runs a program in the folder of the server and waits for it. */
export function run(command: string, words: readonly string[]): void {
  const { status } = spawnSync(command, words, { cwd: SERVER, stdio: "inherit" });
  if (status !== 0) {
    throw new Error(`${command} ${words.join(" ")} has failed.`);
  }
}
