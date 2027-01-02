import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some drive or fly through a whole village. This is only for a test that hangs, not for a slow computer.
    testTimeout: 60_000,
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.ts"],
      // The server's tests hold every map to its rules.
      exclude: ["src/maps/**"],
      reporter: ["text-summary", "html"],
      thresholds: { statements: 91, branches: 79, functions: 88, lines: 91 },
    },
  },
});
