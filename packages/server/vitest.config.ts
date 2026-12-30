import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: {
    include: ["test/**/*.test.ts"],
    // Some play minutes of a match, or build a whole map. This is only for a test that hangs: how long one takes says
    // more about the computer than about the code.
    testTimeout: 60_000,
  },
});
