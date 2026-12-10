import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "single" ? [viteSingleFile()] : [])],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  // In development the API runs on :8787; proxying keeps cookies same-origin.
  server: {
    proxy: { "/api": { target: "http://localhost:8787", changeOrigin: false } },
  },
  build: mode === "single" ? { outDir: "dist-single" } : undefined,
}));
