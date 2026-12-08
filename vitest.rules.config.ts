import { defineConfig } from "vitest/config";

// Security-rules tests. They need the Firebase Emulator Suite (Java 11+):
//   npm run test:rules
export default defineConfig({
  test: { environment: "node", include: ["tests/rules/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000, fileParallelism: false },
});
