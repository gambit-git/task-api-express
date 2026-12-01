import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // tests/task.services.test.ts usa node:test y se ejecuta con test:unit.
    include: ["tests/api.test.ts"],
    setupFiles: ["./tests/setup-env.ts"],
    fileParallelism: false,
    clearMocks: true,
    restoreMocks: true,
  },
});
