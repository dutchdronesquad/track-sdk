import assert from "node:assert/strict";
import { build } from "esbuild";

// Count subscriptions at the public handle boundary. The real package still
// owns every command, render, state transition and event.
const observe = `
async function mountTrack(...args) {
  const track = await mountReal(...args);
  window.viewer = track;
  return { ...track, on(event, listener) {
    const off = track.on(event, listener);
    window.subscriptions++;
    return () => { window.subscriptions--; off(); };
  } };
}`;

async function bundle(source, react) {
  const contents =
    source.replace(
      "import { mountTrack }",
      "import { mountTrack as mountReal }"
    ) +
    observe +
    (react
      ? `
 import {createRoot} from "react-dom/client";
 const root = createRoot(document.querySelector("main"));
 root.render(<Track/>);
 window.removeExample = () => root.unmount();`
      : "\nwindow.removeExample = dispose;");
  const { outputFiles } = await build({
    stdin: { contents, loader: "jsx", resolveDir: process.cwd() },
    jsx: "automatic",
    bundle: true,
    format: "esm",
    outfile: "controls.js",
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return {
    script: outputFiles.find((f) => f.path.endsWith(".js")).text,
    style: outputFiles.find((f) => f.path.endsWith(".css")).text,
  };
}
export async function controlExamples(page, base) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
  await page.goto(base + "/docs/methods", { waitUntil: "networkidle" });
  await fits();
  const seek = page.locator("#flight-seek");
  assert.ok(await seek.evaluate((el) => el.open));
  await seek.locator("summary").click();
  assert.ok(await seek.evaluate((el) => !el.open));
  await page.goto(base + "/docs/methods#createTrackDrawViewer");
  await page.locator("#createTrackDrawViewer").waitFor();
  await page.goto(base + "/docs/methods#flight-seek");
  await page
    .getByText("flight.seek(progress: number): boolean", { exact: true })
    .waitFor();
  await page.goto(base + "/docs/custom-controls");
  await fits();
  await page.setViewportSize(viewport);
  const toolbar = page.getByRole("group", { name: "Host controls" });
  const button = (name) => toolbar.getByRole("button", { name, exact: true });
  await button("Play").click();
  await button("Pause").press("Enter");
  await button("Resume").click();
  await toolbar.getByRole("slider").press("ArrowRight");
  await button("Resume").waitFor();
  await button("2D").click();
  await page.getByText("Switch to 3D to fly.").waitFor();
  assert.ok(await toolbar.getByRole("slider").isDisabled());
  await button("3D").click();
  const examples = [];
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedToolbar = text;
        },
      },
    })
  );
  for (const name of ["JavaScript", "React"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    const source = await page.evaluate(() => window.copiedToolbar);
    examples.push(await bundle(source, name === "React"));
  }
  await page
    .getByRole("link", { name: "Try the commands live", exact: true })
    .click();
  await page
    .locator("button[aria-pressed=true]")
    .filter({ hasText: "Controls" })
    .waitFor();
  assert.equal(new URL(page.url()).searchParams.get("tab"), "controls");
  return examples;
}
export async function checkToolbar(page, base, examples, fallback) {
  for (const { script, style } of examples) {
    await page.goto(base + "/embed");
    await page.addStyleTag({ content: style });
    await page.evaluate(() => {
      window.subscriptions = 0;
    });
    const host = page.locator("main > button");
    for (let n = 0; n < (fallback ? 1 : 2); n++) {
      await page.addScriptTag({ type: "module", content: script });
      await page.locator("canvas:visible").first().waitFor();
      await page.waitForFunction(() => window.subscriptions > 0);
      assert.equal(await page.evaluate(() => window.subscriptions), 1);
      if (fallback) {
        assert.ok(await host.isDisabled());
        assert.equal(
          await page.evaluate(() => window.viewer.getState().view),
          "2d"
        );
      } else {
        await host.click();
        await host.filter({ hasText: "Pause" }).waitFor();
        await page.evaluate(() =>
          window.viewer.update({ flyThrough: { showControls: true } })
        );
        await page
          .locator(".trackdraw-viewer")
          .getByRole("button", { name: "Pause", exact: true })
          .click();
        await host.filter({ hasText: "Resume" }).click();
        await host.filter({ hasText: "Pause" }).waitFor();
        await page.evaluate(() => window.viewer.flight.stop());
        await host.filter({ hasText: "Play" }).waitFor();
        await page.evaluate(() =>
          window.viewer.update({ flyThrough: { raceLineId: "missing" } })
        );
        await page.waitForFunction(
          () => !window.viewer.getState().flightAvailable
        );
        await page.locator("main > button:disabled").waitFor();
      }
      await page.evaluate(() => window.removeExample());
      await page.waitForFunction(
        () => window.subscriptions === 0 && !document.querySelector("canvas")
      );
    }
  }
}
