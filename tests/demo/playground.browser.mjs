import { checkCompactToolbar } from "./toolbar.browser.mjs";
import { checkEmbed } from "./embed.browser.mjs";
import { checkExamples } from "./examples.browser.mjs";
import { checkDocsLayout } from "./docs-layout.browser.mjs";
import { checkHomeLayout } from "./home-layout.browser.mjs";
import { checkPresets } from "./presets.browser.mjs";
import { checkDataGuides } from "./data-guides.browser.mjs";
import { controlExamples, checkToolbar } from "./control-guides.browser.mjs";
import { guideExamples } from "./viewer-guides.browser.mjs";
import { checkRace } from "./race-event.browser.mjs";
// Run after the static build. Serve only the built files and generated examples.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" }),
  args:
    process.platform === "darwin"
      ? ["--enable-gpu", "--use-angle=metal"]
      : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  await checkEmbed(browser);
  await checkCompactToolbar(browser);
  const page = await browser.newPage({
    viewport: { width: 1024, height: 740 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const base = "https://portal.test";
  const action = (name) =>
    page.locator(".pg-panel").getByRole("button", { name, exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const code = () => page.locator(".pg-code code").first().innerText();
  let viewerDir = "packages/viewer";
  const published = resolve(
    "node_modules/.starter-test/node_modules/@trackdraw/viewer"
  );
  if (existsSync(published)) await checkDataGuides(browser, base);
  let html = "",
    snapshot;
  await page.route(base + "/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/missing/page")
      return route.fulfill({ status: 404, path: "demo/dist/client/404.html" });
    if (path === "/embed")
      return route.fulfill({ contentType: "text/html", body: html });
    if (
      path === "/events/lowland-open/tracks/qualifying" ||
      path === "/events/lowland-open/tracks/final"
    )
      return route.fulfill({
        path:
          "demo/race-event/" +
          (path.endsWith("final") ? "apex-finals" : "apex-circuit") +
          ".snapshot.json",
      });
    if (path === "/apex-finals.snapshot.json")
      return route.fulfill({
        path: "demo/race-event/apex-finals.snapshot.json",
      });
    if (path === "/apex-circuit.snapshot.json")
      return route.fulfill({
        path: "demo/race-event/apex-circuit.snapshot.json",
      });
    if (
      path === "/vendor/trackdraw-viewer.css" ||
      path === "/vendor/trackdraw-viewer.global.js"
    )
      return route.fulfill({
        path: published + "/dist/static/" + path.slice("/vendor/".length),
      });
    if (path === "/track.snapshot.json")
      return route.fulfill({ path: snapshot });
    if (path.startsWith("/trackdraw-viewer."))
      return route.fulfill({ path: viewerDir + "/dist/static" + path });
    return route.fulfill({
      path:
        "demo/dist/client" +
        (path === "/" ? "/index" : path) +
        (path.includes(".") ? "" : ".html"),
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  const privileged = [];
  await page.route("https://trackdraw.app/api/**", (route) => {
    privileged.push(route.request().method());
    return route.abort();
  });
  for (const guide of ["backend", "live-or-pinned", "rest-api"]) {
    await page.goto(base + "/docs/" + guide);
    if (guide === "rest-api") {
      assert.equal(
        await page.locator(".contract-link").getAttribute("href"),
        "https://trackdraw.app/api/v1/openapi.json"
      );
      const requests = page.locator("#requests button");
      assert.equal(await requests.count(), 4);
      for (const row of await requests.all()) {
        await row.click();
        const path = (await row.innerText())
          .replace(/^GET\s+/, "")
          .replace("{id}", "apex-circuit");
        assert.ok(
          (await page.locator("#request-example pre").innerText()).includes(
            "/api/v1" + path + "'"
          )
        );
        await page
          .getByRole("button", { name: "Response (200)", exact: true })
          .click();
        const response = JSON.parse(
          await page.locator("#request-example pre").textContent()
        );
        assert.equal(response.meta.api_version, "v1");
      }
      await page.goto(base + "/docs/rest-api#details");
      await page.locator("#details[aria-expanded=true]").waitFor();
    }
    const examples = page.locator(".backend-code");
    assert.ok(await examples.count());
    for (const example of await examples.all()) {
      const option = example
        .locator('button:enabled[aria-pressed="false"]')
        .first();
      const before = await example.locator("pre").innerText();
      await option.press("Enter");
      assert.notEqual(await example.locator("pre").innerText(), before);
      if (guide === "backend") {
        await example
          .getByRole("button", { name: "curl", exact: true })
          .click();
        assert.match(await example.locator("pre").innerText(), /curl -q/);
        await example
          .getByRole("button", { name: "Laravel", exact: true })
          .click();
        assert.equal(await example.locator("pre").innerText(), before);
      }
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390
    );
  }
  assert.deepEqual(privileged, []);
  assert.equal((await page.goto(base + "/missing/page")).status(), 404);
  await page
    .getByRole("heading", { name: "This page has moved or never existed" })
    .waitFor();
  assert.equal(page.url(), base + "/missing/page");
  assert.deepEqual(
    await page
      .locator(".guide-missing nav a")
      .evaluateAll((links) => links.map((a) => a.pathname)),
    [
      "/docs/quick-start",
      "/playground",
      "/docs/configuration",
      "/docs/troubleshooting",
    ]
  );
  await page.locator(".guide-missing .docs-search").click();
  const search = page.getByRole("combobox", { name: "Search docs" });
  await search.fill("curtain");
  assert.deepEqual(
    await page.locator("#guide-results small").allTextContents(),
    ["Setting", "Setting", "Guide", "Example"]
  );
  assert.equal(
    await page.locator("#guide-results mark").innerText(),
    "Curtain"
  );
  await search.press("ArrowDown");
  await search.press("ArrowDown");
  await search.press("Enter");
  await page.waitForURL(base + "/docs/configuration#hide-curtain");
  await page.locator("#hide-curtain").waitFor();
  await page.goto(base + "/docs/troubleshooting#blank");
  await page.locator("#blank[aria-current]").waitFor();
  await page.locator("#controls").click();
  await page.locator("#controls[aria-current]").waitFor();
  assert.match(
    await page.locator(".symptoms section").innerText(),
    /stylesheet/
  );
  await page.goto(base + "/docs/troubleshooting#versions");
  await page.waitForURL(base + "/docs/versions");
  await page.locator("#features").waitFor();
  assert.equal(await page.locator("#features [role=row]").count(), 7);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390
  );
  await page.goto(base + "/docs");
  await page.waitForLoadState("networkidle");
  await checkDocsLayout(page, base);
  await click("Docs Overview");
  await page.locator("#docs-menu [aria-current]").waitFor();
  await click("Search docs");
  const input = page.getByRole("combobox", { name: "Search docs" });
  await input.fill("scenarios");
  await page.getByText(/No results/).waitFor();
  await input.fill("camera");
  await input.press("ArrowDown");
  assert.equal(await input.getAttribute("aria-activedescendant"), "result-1");
  await input.press("Escape");
  await page.waitForSelector(".docs-search:focus");
  for (const [query, target] of [
    ["showRaceLineCurtain", "configuration#curtain"],
    ["getState()", "events#state"],
  ]) {
    await page.keyboard.press("/");
    await input.fill(query);
    await input.press("Enter");
    await page.waitForURL(base + "/docs/" + target);
    await page
      .locator(
        query === "getState()" ? "article :target + p" : "article :target"
      )
      .filter({ hasText: query })
      .waitFor();
    await page.goBack({ waitUntil: "networkidle" });
    assert.equal(page.url(), base + "/docs");
  }
  await page.goto(base + "/docs/events#state");
  assert.equal(await page.locator("h2:target").textContent(), "The state");
  await page.goto(base + "/docs/events", { waitUntil: "networkidle" });
  await page.locator("#subscribe button").filter({ hasText: "React" }).click();
  assert.match(
    await page.locator("#subscribe pre").innerText(),
    /useSyncExternalStore/
  );
  await page
    .locator("#subscribe button")
    .filter({ hasText: "JavaScript" })
    .click();
  assert.match(
    await page.locator("#subscribe pre").innerText(),
    /viewer.on\("statechange"/
  );
  await page.goto(base + "/docs?from=old#snapshot");
  await page.waitForURL(base + "/docs/quick-start?from=old#snapshot");
  assert.equal(
    await page
      .locator(".portal-nav")
      .evaluate((el) => getComputedStyle(el).borderBottomWidth),
    "1px"
  );
  await page.goto(base + "/");
  await page.locator(".live-demo canvas:visible").first().waitFor();
  await checkHomeLayout(page);
  assert.match(
    await page.locator(".starter code").textContent(),
    /source: "\/apex-circuit.snapshot.json"/
  );
  await page.locator(".live-demo .viewer-poster").waitFor();
  await page.locator(".live-demo .lab-screen").click();
  await page
    .locator(".live-demo .viewer-poster")
    .waitFor({ state: "detached" });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390
  );
  await button("Open navigation").focus();
  const header = page.locator(".portal-nav");
  const headerBox = await header.boundingBox();
  const toggleBox = await button("Open navigation").boundingBox();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  const menu = page.locator(".portal-menu");
  const phone = page.viewportSize();
  const panel = menu.locator(".portal-menu-panel");
  assert.equal(
    await panel.evaluate((el) => getComputedStyle(el).animationName),
    "none"
  );
  assert.deepEqual(await header.boundingBox(), headerBox);
  assert.deepEqual(await button("Close navigation").boundingBox(), toggleBox);
  assert.equal(await menu.locator(".portal-brand, .docs-search").count(), 0);
  const panelBox = await panel.boundingBox();
  assert.equal(panelBox.y, headerBox.y + headerBox.height);
  assert.equal(panelBox.width, phone.width);
  assert.ok(panelBox.height < 320, "The phone menu is as tall as its content");
  await page.setViewportSize({ width: 768, height: 1024 });
  assert.equal((await panel.boundingBox()).width, 352);
  await page.setViewportSize(phone);
  assert.equal(await menu.locator("nav a").count(), 4);
  assert.equal(
    await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
    true
  );
  for (let i = 0; i < 9; i++) {
    assert.ok(await menu.evaluate((el) => el.contains(document.activeElement)));
    await page.keyboard.press("Tab");
  }
  const theme = () => page.locator("html").getAttribute("data-theme");
  await click("Dark theme");
  assert.equal(await theme(), "dark");
  await click("System theme");
  assert.equal(await theme(), null);
  await click("Light theme");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".menu-toggle:focus");
  await click("Open navigation");
  await page.mouse.click(phone.width / 2, phone.height - 20);
  await menu.waitFor({ state: "detached" });

  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const [width, property] of [
    [640, "translate"],
    [639, "clip-path"],
  ]) {
    await page.setViewportSize({ width, height: phone.height });
    await click("Open navigation");
    assert.equal((await menu.boundingBox()).y, headerBox.height);
    assert.equal(
      await panel.evaluate(
        (el, name) =>
          getComputedStyle(el)
            .getPropertyValue(
              name === "translate" ? "--menu-shift" : "--menu-from"
            )
            .trim() !== "none",
        property
      ),
      true
    );
    await click("Close navigation");
    await page.waitForSelector(".menu-toggle:focus");
  }
  await page.setViewportSize(phone);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator(".live-demo canvas:visible").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  const pictures = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((entry) => entry.name)
  );
  assert.ok(pictures.some((url) => url.includes("code-tall-light")));
  assert.ok(
    !pictures.some((url) =>
      /code-wide-|code-tall-dark|ways-dark|foot-dark/.test(url)
    )
  );
  const home = {};
  if (existsSync(published)) {
    for (const format of ["JavaScript", "React", "HTML"]) {
      await click(format);
      home[format] = await page.locator(".starter code").textContent();
    }
  } else if (process.env.CI)
    assert.fail("Install the published Quick start viewer first");
  await click("Hall");
  await page.locator(".live-demo code").filter({ hasText: "hall" }).waitFor();
  await click("Fly the lap");
  await click("Stop flight");
  const article = await checkExamples(page, base);
  const eventExample = await checkRace(page, base);
  await checkPresets(page, base);
  for (const [legacy, title] of [
    ["harbour", "Apex Circuit"],
    ["breakwater", "Apex Finals"],
  ]) {
    await page.goto(base + "/playground?track=" + legacy);
    await page.locator(".pg-track>button").filter({ hasText: title }).waitFor();
  }
  await page.goto(base + "/explorer");
  await page.getByRole("heading", { name: "State now" }).waitFor();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    // The responsive header may remount between visibility and geometry checks.
    await page.waitForFunction(
      (left) =>
        document
          .querySelector(".portal-nav .portal-brand")
          ?.getBoundingClientRect().x === left,
      width === 390 ? 20 : 24
    );
    for (const mode of ["Settings", "Controls"]) {
      await click(mode);
      await page.locator(".playback-hint").waitFor({ state: "hidden" });
      const mobile = width === 390;
      const playback = mode === "Controls" ? 68 : 0;
      const screen = await page.locator(".viewer-mount").boundingBox();
      assert.deepEqual(
        { ...screen, height: Math.round(screen.height) },
        {
          x: 0,
          y: mobile ? 65 : 120,
          width: mobile ? 390 : 1000,
          height: mobile ? 262 : 844 - 120 - playback,
        }
      );
      // The tool fills the window: the page does not scroll and has no footer.
      assert.deepEqual(
        await page.evaluate(() => {
          const { scrollWidth, scrollHeight } = document.documentElement;
          return [scrollWidth, scrollHeight, document.querySelector("footer")];
        }),
        [width, 844, null]
      );
      if (!mobile) {
        const dock = await page.locator(".pg-dock").boundingBox();
        assert.equal(dock.y + dock.height, 844);
      }
    }
  }
  const scene = page.getByRole("combobox", { name: "Scene", exact: true });
  await click("Settings");
  await page.locator(".pg-track>button").click();
  await page.getByRole("button", { name: /^Technical Challenge/ }).click();
  await scene.selectOption("daylight");
  await page.getByLabel("Obstacle numbers").check();
  await click("Controls");
  await page.reload();
  await page.getByRole("heading", { name: "State now" }).waitFor();
  assert.equal(
    await page.locator(".pg-track>button").innerText(),
    "Technical Challenge"
  );
  await click("Settings");
  assert.equal(await scene.inputValue(), "daylight");
  assert.ok(await page.getByLabel("Obstacle numbers").isChecked());
  await click("Reset");
  assert.equal(
    await page.locator(".pg-track>button").innerText(),
    "Apex Circuit"
  );
  await scene.selectOption("hall");
  await click("Controls");
  await page
    .locator(".pg-events")
    .filter({ hasText: /statechange\s*hall/ })
    .waitFor();
  await action("2D").click();
  await page.getByText("Switch to 3D to fly.").waitFor();
  assert.ok(await action("Play").isDisabled());
  await action("3D").click();
  await action("Play").click();
  await action("Pause").click();
  await page
    .locator(".pg-events")
    .getByText("viewer.flight.pause()", { exact: true })
    .waitFor();
  await click("Settings");
  await click("Controls");
  await page
    .locator(".pg-state")
    .filter({ hasText: /cameraMode\s*"paused"/ })
    .waitFor();
  await action("Play").click();
  await page
    .locator(".pg-state")
    .filter({ hasText: /cameraMode\s*"flight"/ })
    .waitFor();
  assert.ok(!decodeURIComponent(page.url()).includes("progress"));
  await page
    .locator(".pg-events")
    .getByText("statechange", { exact: true })
    .first()
    .waitFor();
  await action("Stop").click();
  await click("JavaScript");
  const custom = await code();
  assert.match(custom, /flight.pause/);
  await click("React");
  assert.match(await code(), /useSyncExternalStore/);
  await click("Events");
  await click("Clear");
  await page.getByText("Waiting for an action…").waitFor();
  await click("Settings");
  await click("Phone");
  assert.equal((await page.locator(".viewer-mount").boundingBox())?.width, 390);
  await click("Full width");
  assert.equal(
    (await page.locator(".viewer-mount").boundingBox())?.width,
    1000
  );
  await click("JSON");
  await click("Interactive");
  const download = page.waitForEvent("download");
  await page.locator(".pg-track>button").click();
  await click("Download Apex Circuit");
  snapshot = await (await download).path();
  await page.keyboard.press("Escape");
  const examples = {};
  for (const format of ["JavaScript", "React", "HTML", "JSON"]) {
    await click(format);
    examples[format] = await code();
  }

  const guides = existsSync(published) ? await guideExamples(page, base) : {};
  const toolbars = await controlExamples(page, base);
  html = '<main><div id="track" style="height:480px"></div></main>';
  await checkToolbar(page, base, toolbars, false);
  // Force the WebGL fallback for each standalone example.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.includes("webgl") ? null : get.call(this, kind, ...args);
    };
  });
  await checkToolbar(page, base, toolbars, true);
  await page.goto(base + "/playground");
  await click("Event screen");
  await page
    .locator(".playback-hint")
    .filter({ hasText: "3D is unavailable. The map still works." })
    .waitFor();
  await page.locator(".lab-screen canvas:visible").first().waitFor();
  for (const [label, group] of [
    ["Playground", examples],
    ["Race event", { Inertia: eventExample }],
    ["Home", home],
    ["Article", { JavaScript: article }],
    ["Guides", guides],
  ]) {
    const usePublished = ["Home", "Guides", "Article"].includes(label);
    if (usePublished) viewerDir = published;
    for (const [format, source] of Object.entries(group)) {
      if (format === "HTML") html = source;
      else {
        let contents = source;
        if (format === "React")
          contents +=
            '\nimport { createRoot } from "react-dom/client";createRoot(document.body.appendChild(document.createElement("main"))).render(<Track/>);';
        if (!usePublished && format === "JavaScript") contents += "\n" + custom;
        if (format === "JSON")
          contents =
            'import {mountTrack} from "@trackdraw/viewer"; await mountTrack("#track",{source:"./track.snapshot.json",...' +
            JSON.stringify(JSON.parse(source)) +
            "});";
        const result = await build({
          stdin: {
            contents,
            loader: "jsx",
            resolveDir: usePublished
              ? resolve("node_modules/.starter-test")
              : process.cwd(),
          },
          jsx: "automatic",
          bundle: true,
          format: "esm",
          outfile: "example.js",
          write: false,
          define: { "process.env.NODE_ENV": '"production"' },
        });
        const js = result.outputFiles.find((file) =>
          file.path.endsWith(".js")
        ).text;
        const css =
          result.outputFiles.find((file) => file.path.endsWith(".css"))?.text ??
          "";
        html =
          "<style>" +
          css +
          '</style><div id="track" style="height:480px"></div><script type="module">' +
          js.replaceAll("</script", "<\\/script") +
          "</script>";
      }
      await page.goto(base + "/embed");
      await page.locator("canvas:visible").first().waitFor();
      if (!usePublished && format === "JavaScript")
        assert.ok(await button("Play").isDisabled());
      if (format === "Inertia") {
        await click("final");
        await page
          .getByRole("heading", { name: "Apex Finals · Revision 12" })
          .waitFor();
        await page.locator("canvas:visible").first().waitFor();
      }
      assert.deepEqual(errors, []);
      console.log(label, format, "rendered without WebGL");
    }
  }
} finally {
  await browser.close();
}
