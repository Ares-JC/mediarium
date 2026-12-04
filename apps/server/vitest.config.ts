import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["@mediarium/test/setup"],
  },
});
