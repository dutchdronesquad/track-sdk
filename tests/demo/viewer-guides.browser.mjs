import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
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
  const viewportBeforeGuides = page.viewportSize();
  const imports =
    'import { mountTrack } from "@trackdraw/viewer";\nimport "@trackdraw/viewer/static/trackdraw-viewer.css";';
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = async () =>
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390
    );
  await page.goto(base + "/docs/configuration", { waitUntil: "networkidle" });
  await fits();
  assert.equal(await page.locator(".guide-setting:visible").count(), 5);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedOptions = text;
        },
      },
    })
  );
  await page
    .locator("#hide-curtain")
    .getByRole("button", { name: "Copy" })
    .click();
  const settings = await page.evaluate(() => window.copiedOptions);
  assert.equal(settings, await page.locator("#hide-curtain pre").textContent());
  output.Sportpaleis = `${imports}
await mountTrack("#track",{source:"/apex-circuit.snapshot.json",initialView:"3d",${settings}});`;
  const link = new URL(
    await page.getByText("Open this in the Playground").getAttribute("href"),
    base
  );
  assert.equal(link.searchParams.get("track"), "apex-circuit");
  const options = JSON.parse(link.searchParams.get("options"));
  assert.deepEqual(options, {
    initialView: "3d",
    scene3D: "alkmaar",
    showRaceLineCurtain: false,
  });
  for (const key of ["scene3D", "showRaceLineCurtain"])
    assert.ok(settings.includes(key + ": " + JSON.stringify(options[key])));
  const toggle = page.getByRole("button", {
    name: "Every setting",
    exact: true,
  });
  await toggle.click();
  await page.locator("#camera3D").waitFor();
  await fits();
  await toggle.click();
  await page.goto(base + "/docs/configuration#flight.loop");
  await page.locator('[id="flight.loop"]:target').waitFor();
  await page.goto(base + "/docs/configuration#json");
  await page.locator("#json:target").waitFor();
  await page.setViewportSize(viewportBeforeGuides);
  await page.goto(base + "/docs/loading-tracks");
  output.Loading = await trackGuides(page, base);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/docs/transparent", { waitUntil: "networkidle" });
  await fits();
  for (const name of ["White", "Night", "Sunset"]) {
    await page.getByRole("button", { name, exact: true }).press("Enter");
    await page.locator(".overlay-track." + name).waitFor();
  }
  await page.getByRole("button", { name: "Explore Apex Finals in 3D" }).click();
  await page.locator(".overlay-track canvas:visible").first().waitFor();
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await fits();
  output.Transparent = `${imports}
const resetButton=document.createElement("button");
${await page.locator(".overlay-code pre").textContent()}
resetButton.click();`;
  await page.setViewportSize(viewportBeforeGuides);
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
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/docs/quick-start", { waitUntil: "networkidle" });
  const [sample] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(".download-track").click(),
  ]);
  assert.equal(sample.suggestedFilename(), "apex-circuit.snapshot.json");
  assert.deepEqual(
    JSON.parse(await readFile(await sample.path(), "utf8")),
    JSON.parse(
      await readFile("demo/race-event/apex-circuit.snapshot.json", "utf8")
    )
  );
  const modulePanel = page
    .locator(".steps .example-code")
    .filter({ hasText: "await mountTrack" });
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedModule = text;
        },
      },
    })
  );
  await modulePanel.getByRole("button", { name: "Copy" }).click();
  output.QuickStart = await page.evaluate(() => window.copiedModule);
  assert.match(output.QuickStart, /static\/trackdraw-viewer.css/);
  assert.match(output.QuickStart, /apex-circuit.snapshot.json/);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base + "/docs/frameworks#vue");
  const component = page.locator("#component pre");
  await page.locator("#vue[aria-pressed=true]").waitFor();
  const { descriptor } = parse(await component.textContent());
  const vue = compileScript(descriptor, {
    id: "track",
    inlineTemplate: true,
    genDefaultAs: "Track",
  });
  output.Vue =
    vue.content +
    '\nimport {createApp} from "vue"; createApp(Track).mount("#track");';
  await page.locator("#svelte").press("Enter");
  await page.locator("#svelte[aria-pressed=true]").waitFor();
  const svelte = compile(await component.textContent(), {
    filename: "Track.svelte",
    generate: "client",
  });
  output.Svelte =
    svelte.js.code +
    '\nimport {mount} from "svelte"; mount(Track,{target:document.querySelector("#track")});';
  await page.locator("#react").click();
  await page.locator("#react[aria-pressed=true]").waitFor();
  output.Component =
    (
      await transform(await component.textContent(), {
        loader: "tsx",
        jsx: "automatic",
      })
    ).code +
    '\nimport { createRoot } from "react-dom/client";createRoot(document.querySelector("#track")).render(<Track source="/apex-circuit.snapshot.json"/>);';
  output.HTML = await page.locator("section:has(#html) pre").textContent();
  await page.setViewportSize(viewport);
  return output;
}

// Run the two excerpts with the host values that the guide leaves to the caller.
async function trackGuides(page, base) {
  const initial = page.viewportSize();
  const loading = await page.locator("section:has(#status) pre").textContent();
  const replace = await page.locator("section:has(#replace) pre").textContent();
  const script = await transform(
    `
import { mountTrack as mount } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";
const source = "/apex-circuit.snapshot.json";
const signal = new AbortController().signal;
const message = document.createElement("p");
function showMessage(text) { throw new Error(text); }
let viewer;
async function mountTrack(...args) {
  viewer = await mount(...args);
  return viewer;
}
async function open() {
${loading}
}
await open();
${replace}
await show("/apex-finals.snapshot.json");
if (message.textContent) throw new Error(message.textContent);
`,
    { loader: "ts" }
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const checkWidth = async () =>
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390
    );
  await checkWidth();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.locator(".load-states canvas:visible").first().waitFor();
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Open your own file" }).click(),
  ]);
  await chooser.setFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await page.locator(".local-track [role=alert]").waitFor();
  await page
    .locator(".track-action input")
    .setInputFiles("demo/race-event/apex-circuit.snapshot.json");
  await page.locator(".local-track canvas:visible").first().waitFor();
  await checkWidth();
  await page
    .locator(".local-track")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  assert.equal(await page.locator(".local-track").count(), 0);
  await page.goto(base + "/docs/scenes");
  await page.evaluate(() => document.fonts.ready);
  await checkWidth();
  const sceneLinks = await page
    .locator("#scenes a")
    .evaluateAll((links) =>
      links.map(
        (a) => JSON.parse(new URL(a.href).searchParams.get("options")).scene3D
      )
    );
  assert.deepEqual(sceneLinks, ["grid", "daylight", "hall", "alkmaar"]);
  const link = new URL(
    await page.locator(".track-action a").getAttribute("href"),
    base
  );
  assert.equal(link.searchParams.get("track"), "apex-circuit");
  assert.deepEqual(JSON.parse(link.searchParams.get("options")).camera3D, {
    position: [23, 32, 48],
    target: [23, 0, 16],
  });
  await page.setViewportSize(initial);
  return script.code;
}
