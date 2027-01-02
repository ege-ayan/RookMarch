import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some play a whole match on a map. This is only for a test that hangs, not for a slow computer.
    testTimeout: 60_000,
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text-summary", "html"],
      // Screens, sound and drawing are left to the browser tests, which do not count here.
      thresholds: { statements: 33, branches: 28, functions: 40, lines: 32 },
    },
  },
});
