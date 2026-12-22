import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: { host: "127.0.0.1", port: Number(process.env.DEMO_PORT ?? 5180) },
  plugins: [
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: false,
        autoSubfolderIndex: false,
        failOnError: true,
      },
    }),
    react(),
  ],
});
