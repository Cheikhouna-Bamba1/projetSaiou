import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // Variables de .env, .env.local, .env.test… (la CI les fournit par process.env).
    env: loadEnv(mode, process.cwd(), ""),
    // Node par défaut ; un test d'interface commence par `// @vitest-environment jsdom`.
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    exclude: ["tests/e2e/**", "node_modules/**"],
    // Les tests tests/db partagent la base locale : pas d'exécution en parallèle.
    fileParallelism: false,
    // Couverture pour SonarQube (npm run coverage) : lcovonly (pas de rapport HTML à linter).
    coverage: {
      provider: "v8",
      reporter: ["text", "lcovonly"],
      include: ["src/**/*.{ts,tsx}"],
    },
  },
}));
