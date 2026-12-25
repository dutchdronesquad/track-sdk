import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";

// The release workflow passes its tag, because npm can take a few minutes to
// report a new version as latest.
async function npmVersion() {
  const tag = process.env.TRACKDRAW_VERSION;
  const version = tag ? tag.replace(/^v/, "") : await latestOnNpm();
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error(`Unexpected @trackdraw/viewer version: ${version}`);
  return version;
}
async function latestOnNpm(): Promise<string> {
  const response = await fetch(
    "https://registry.npmjs.org/@trackdraw/viewer/latest",
    { signal: AbortSignal.timeout(10_000) }
  );
  if (!response.ok) throw new Error(`npm registry returned ${response.status}`);
  return (await response.json()).version;
}

export default defineConfig(async ({ command }) => ({
  define: {
    __NPM_VERSION__: JSON.stringify(
      // Keep the dev server usable offline.
      command === "serve"
        ? await npmVersion().catch(() => "latest")
        : await npmVersion()
    ),
  },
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
}));
