import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "src/server/**/*.test.ts"],
    clearMocks: true,
  },
});
