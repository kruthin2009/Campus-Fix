/**
 * QA-ONLY Vite config. Serves the real CampusFix app but swaps the
 * Firebase-facing service functions for in-memory DEMO data so layouts,
 * role guards and student flows can be screen-tested without credentials.
 * Never used by `npm run build`; nothing here ships to production.
 */
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const MOCKED = ["firebase/auth", "services/userService", "services/towerService", "services/departmentService",
  "services/reportService", "services/notificationService", "services/authService", "services/operationsService"];

function qaMocks(): Plugin {
  return {
    name: "campusfix-qa-mocks",
    enforce: "pre",
    async resolveId(source, importer) {
      if (!importer || source.endsWith("?real") || importer.includes("/qa-harness/mocks/")) return null;
      if (!source.startsWith(".")) return null;
      const abs = path.resolve(path.dirname(importer), source).replace(/\.ts$/, "");
      const rel = path.relative(path.join(root, "src"), abs).split(path.sep).join("/");
      if (MOCKED.includes(rel)) return path.join(__dirname, "mocks", rel.replace("/", "__") + ".ts");
      return null;
    },
  };
}

export default defineConfig({
  root,
  plugins: [qaMocks(), react()],
  server: { port: 5199, strictPort: true },
});
