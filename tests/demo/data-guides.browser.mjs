import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";
import { unzipSync, zipSync } from "fflate";

export async function checkDataGuides(browser, base) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  const requests = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let script = "",
    css = "",
    zip;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base || route.request().method() !== "GET") {
      requests.push(url.origin);
      return route.abort();
    }
    const path = url.pathname;
    if (path === "/host")
      return route.fulfill({
        contentType: "text/html",
        body: '<link rel="stylesheet" href="/local.css"><div id="track" style="height:420px"></div><script type="module" src="/local.js"></script>',
      });
    if (path === "/local.js")
      return route.fulfill({
        contentType: "application/javascript",
        body: script,
      });
    if (path === "/local.css")
      return route.fulfill({ contentType: "text/css", body: css });
    if (path === "/apex-circuit.tdviewer.zip")
      return route.fulfill({ contentType: "application/zip", body: zip });
    return route.fulfill({
      path: "demo/dist/client" + path + (path.includes(".") ? "" : ".html"),
    });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function download(ext) {
    const event = page.waitForEvent("download");
    await button("Download sample ." + ext).click();
    const file = await event;
    return readFile(await file.path());
  }
  try {
    await page.goto(base + "/docs/snapshots");
    const read = await page.locator("#read + .example-code pre").textContent();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    const chooser = page.waitForEvent("filechooser");
    await button("Try your own file").click();
    await (await chooser).setFiles([]);
    const json = JSON.parse(await download("json"));
    const status = page.locator(".file-check [role=status]");
    assert.match(await status.innerText(), /design.shapes.0.width/);
    await button("Restore the sample").press("Enter");
    assert.match(await status.innerText(), /Apex Circuit/);
    await button("Invalid width").click();
    assert.match(await status.innerText(), /A gate needs a width above 0/);
    await button("Wrong version").press("Enter");
    assert.match(
      await status.innerText(),
      /Expected trackdraw.viewer-snapshot.v1/
    );
    const file = page.locator(".file-check input");
    const upload = async (name, buffer, expected) => {
      await file.setInputFiles({
        name,
        buffer,
        mimeType: "application/octet-stream",
      });
      await status.filter({ hasText: expected }).waitFor();
    };
    await upload("broken.json", Buffer.from("{"), "Could not read JSON");
    const newer = structuredClone(json);
    newer.requiredViewer.minRendererVersion = "99.0.0";
    await upload(
      "new.json",
      Buffer.from(JSON.stringify(newer)),
      "requiredViewer"
    );
    zip = await download("zip");
    await upload("sample.zip", zip, "Ready to view");
    const files = unzipSync(zip);
    const asset = Object.keys(files).find((key) => key.endsWith(".webp"));
    assert.ok(asset);
    delete files[asset];
    await upload("missing.zip", Buffer.from(zipSync(files)), "listed textures");
    await page.goto(base + "/docs/archives");
    const sample = await download("tdviewer.zip");
    const picker = page.waitForEvent("filechooser");
    await button("Open your own file").click();
    await (
      await picker
    ).setFiles({
      name: "apex-circuit.tdviewer.zip",
      buffer: sample,
      mimeType: "application/zip",
    });
    await page.locator(".local-track canvas:visible").first().waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    await page
      .locator(".local-track")
      .getByRole("button", { name: "Close" })
      .click();
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.archiveSource = text;
          },
        },
      })
    );
    await button("Copy").click();
    const archive = await page.evaluate(() => window.archiveSource);
    // Bundle the exact examples against the published pair. Only our local host is reachable.
    const result = await build({
      stdin: {
        contents: `
 import "@trackdraw/viewer/static/trackdraw-viewer.css";
 ${read.slice(0, read.indexOf("\n"))}
 function readTrack(json) {
 ${read.slice(read.indexOf("\n"))}
 return design;
 }
 ${archive}
 window.demo={readTrack,showTrack,pack,preview,readViewerArchive,assertViewerSnapshotSupported};`,
        resolveDir: resolve("node_modules/.starter-test"),
      },
      bundle: true,
      format: "esm",
      outfile: "local.js",
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
    });
    script = result.outputFiles.find((f) => f.path.endsWith(".js")).text;
    css = result.outputFiles.find((f) => f.path.endsWith(".css")).text;
    await page.goto(base + "/host");
    const checks = await page.evaluate(async (json) => {
      const {
        readTrack,
        showTrack,
        pack,
        preview,
        readViewerArchive,
        assertViewerSnapshotSupported,
      } = window.demo;
      const info = readTrack(json);
      const rejected = (value) => {
        try {
          readTrack(value);
          return false;
        } catch {
          return true;
        }
      };
      const bytes = new Uint8Array(
        await (await fetch("./apex-circuit.tdviewer.zip")).arrayBuffer()
      );
      const source = readViewerArchive(bytes);
      assertViewerSnapshotSupported(source.snapshot);
      const copy = await pack(source.snapshot, async (asset) =>
        source.assets.get(asset.path)
      );
      const urls = new Set();
      const create = URL.createObjectURL,
        revoke = URL.revokeObjectURL;
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        urls.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        urls.delete(url);
        revoke(url);
      };
      const cleanup = await showTrack();
      const mounted = urls.size;
      cleanup();
      const released = urls.size === 0;
      window.stopPreview = preview(document.querySelector("#track"), copy);
      const image = new Image();
      image.src = [...urls][0];
      await image.decode();
      return [
        info.title,
        info.field.width,
        info.shapes[0].kind,
        rejected({}),
        rejected({ ...json, schema: "v9" }),
        mounted,
        released,
        image.naturalWidth,
      ];
    }, json);
    assert.deepEqual(checks, [
      "Apex Circuit",
      46,
      "gate",
      true,
      true,
      1,
      true,
      64,
    ]);
    await page.locator("canvas:visible").first().waitFor();
    await page.evaluate(() => window.stopPreview());
    assert.equal(await page.locator("canvas").count(), 0);
    await page.goto(base + "/playground");
    await page.evaluate(() => {
      window.localUrls = new Set();
      const create = URL.createObjectURL,
        revoke = URL.revokeObjectURL;
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        window.localUrls.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        window.localUrls.delete(url);
        revoke(url);
      };
    });
    await page.locator(".pg-track>button").click();
    await page.locator(".pg-picker input").setInputFiles({
      name: "private.tdviewer.zip",
      buffer: sample,
      mimeType: "application/zip",
    });
    await page.getByText("private.tdviewer.zip", { exact: true }).waitFor();
    await page.locator(".pg-stage canvas:visible").first().waitFor();
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.archiveSource = text;
          },
        },
      })
    );
    await button("Code").click();
    await button("Copy").click();
    const copied = await page.evaluate(() => window.archiveSource);
    assert.match(copied, /your-track.tdviewer.zip/);
    assert.doesNotMatch(copied, /private/);
    await button("Share settings").click();
    const shared = await page.evaluate(() => window.archiveSource);
    assert.equal(shared, page.url());
    assert.doesNotMatch(shared, /private|blob:/);
    await page.waitForFunction(() => window.localUrls.size > 0);
    await button("Reset").click();
    await button("Settings").click();
    await page.waitForFunction(() => window.localUrls.size === 0);
    await page.getByText("Apex Circuit", { exact: true }).first().waitFor();
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
  } finally {
    await page.close();
  }
}
