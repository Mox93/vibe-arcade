import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  server: {
    port: 3000,
    host: true,
    allowedHosts: true, // needed for VS Code forwarded URLs
    // One public port: forward the socket to the Bun game server.
    proxy: { "/ws": { target: "ws://localhost:3001", ws: true } },
  },
  resolve: { tsconfigPaths: true },
  plugins: [tailwindcss(), tanstackStart(), viteReact()],
});
