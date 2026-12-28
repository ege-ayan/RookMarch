import { spawnSync } from "node:child_process";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

import { keepFormerFiles } from "@rookmarch/tools/hosting/former-files";
import { build } from "vite";

import { settings } from "../settings.ts";
import { ORIGIN } from "../src/addresses.ts";
import { changedPaths, changesSince } from "../src/discovery/page-changes.ts";
import { PAGES } from "../src/site.ts";
import { liveChanges, report } from "./index-now.ts";

/** Builds the website, puts it online, and tells search engines which pages say something new. */
const DAY = "yyyy-mm-dd".length;

// A slow connection takes longer than the quarter of a second that Node waits for each address.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

const before = await liveChanges();
const after = changesSince(before, PAGES.values(), new Date().toISOString().slice(0, DAY));
const changed = changedPaths(before, after);
await build({ configFile: false, ...settings(after) });
await keepFormerFiles(ORIGIN, `${import.meta.dirname}/../dist`);
const { status } = spawnSync("wrangler", ["deploy"], { cwd: `${import.meta.dirname}/..`, stdio: "inherit" });
if (status !== 0) {
  throw new Error("The website could not be put online.");
}
if (changed.length === 0) {
  console.info("No page says anything new.");
} else {
  // The website is online either way, so a search engine that does not answer is no reason to fail.
  await report(changed, after).then(
    () => {
      console.info(`Reported ${changed.length} changed pages to IndexNow.`);
    },
    (error: unknown) => {
      console.warn("The changed pages could not be reported.", error);
    },
  );
}
