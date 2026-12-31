import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/{actions,lib}/**/*.test.ts", "src/app/**/route.test.ts"],
    exclude: [...configDefaults.exclude, ".next/**"],
  },
});
