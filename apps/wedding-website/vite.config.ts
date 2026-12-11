import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5175,
  },
  // The server render bundle (dist/server) carries React and everything else inside it, so the
  // Node process on the droplet needs no node_modules of its own.
  ssr: {
    noExternal: true,
  },
});
