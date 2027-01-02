import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some drive or fly through a whole village. This is only for a test that hangs, not for a slow computer.
    testTimeout: 60_000,
  },
});
