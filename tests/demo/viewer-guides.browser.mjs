import { createRequire } from "node:module";
import { resolve } from "node:path";
import assert from "node:assert/strict";

// Compile the source shown in Docs, using the isolated npm starter installation.
export async function guideExamples(page, base) {
  const starter = createRequire(
    resolve("node_modules/.starter-test/package.json")
  );
  const { parse, compileScript } = starter("vue/compiler-sfc");
  const { compile } = starter("svelte/compiler");
  const output = {};
  await page.goto(base + "/docs/configuration");
  const code = () =>
    page.locator("article .lab-code code").first().textContent();
  output.Sportpaleis = await code();
  const link = new URL(
    await page.getByText("Open this in the Playground").getAttribute("href"),
    base
  );
  assert.equal(link.searchParams.get("track"), "circuit");
  const options = JSON.parse(link.searchParams.get("options"));
  assert.deepEqual(options, {
    initialView: "3d",
    scene3D: "alkmaar",
    showRaceLineCurtain: false,
  });
  for (const [key, value] of Object.entries(options))
    assert.ok(
      output.Sportpaleis.includes(
        JSON.stringify(key) + ": " + JSON.stringify(value)
      )
    );
  await page.goto(base + "/docs/loading-tracks");
  output.Loading = await code();
  await page.goto(base + "/docs/transparent");
  await page.locator(".overlay-track canvas:visible").first().waitFor();
  await page.getByRole("button", { name: "Night", exact: true }).press("Enter");
  await page.locator(".overlay-track.Night").waitFor();
  output.Transparent = await code();
  await page.getByText("Open the livestream overlay").click();
  await page.getByRole("heading", { name: "Livestream overlay" }).waitFor();
  // Test the complete copied module, including the imports above the excerpt.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedOverlay = text;
        },
      },
    });
  });
  const panels = page.locator(".overlay-guide .example-code");
  await panels
    .filter({ hasText: "const viewer = await mountTrack" })
    .getByRole("button", { name: "Copy", exact: true })
    .click();
  const script = await page.evaluate(() => window.copiedOverlay);
  const css = await panels
    .filter({ hasText: "overlay.css" })
    .locator("pre")
    .textContent();
  output.Overlay = script.replace(
    'import "./overlay.css";',
    `document.head.appendChild(document.createElement("style")).textContent = ${JSON.stringify(css)};`
  );
  await page.goto(base + "/docs/frameworks#vue");
  await page.locator(".framework-links #vue[aria-current]").waitFor();
  const { descriptor } = parse(await code());
  const vue = compileScript(descriptor, {
    id: "track",
    inlineTemplate: true,
    genDefaultAs: "Track",
  });
  output.Vue =
    vue.content +
    '\nimport {createApp} from "vue"; createApp(Track).mount("#track");';
  await page.locator(".framework-links #svelte").press("Enter");
  await page.locator(".framework-links #svelte[aria-current]").waitFor();
  const svelte = compile(await code(), {
    filename: "Track.svelte",
    generate: "client",
  });
  output.Svelte =
    svelte.js.code +
    '\nimport {mount} from "svelte"; mount(Track,{target:document.querySelector("#track")});';
  return output;
}
