import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    css: false,
    env: {
      VITE_FIREBASE_API_KEY: "test", VITE_FIREBASE_AUTH_DOMAIN: "test.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "campusfix-test", VITE_FIREBASE_STORAGE_BUCKET: "campusfix-test.appspot.com",
      VITE_FIREBASE_APP_ID: "1:0:web:test",
    },
  },
});
