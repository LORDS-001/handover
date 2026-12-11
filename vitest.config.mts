import { defineConfig } from "vitest/config";

// Windows note: if tests fail with "Vitest failed to find the runner", the shell's
// working directory has a lower-case drive ("c:\..."). Run from "C:\..." instead.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
