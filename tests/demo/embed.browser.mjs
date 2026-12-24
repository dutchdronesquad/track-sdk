import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export async function checkEmbed(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 620 } });
  try {
    await page.setContent(
      '<div id="course" style="width:640px;height:360px"></div><div style="height:200vh"></div>'
    );
    const dir = "packages/viewer/dist/static/trackdraw-viewer";
    await page.addStyleTag({ path: dir + ".css" });
    await page.addScriptTag({ path: dir + ".global.js" });
    await page.evaluate(
      (design) => {
        window.states = [];
        window.options = {
          design,
          labels: { wheelHint: "Scroll with Ctrl" },
          onViewStateChange: (s) => window.states.push(s),
        };
        window.viewer = window.TrackDrawViewer.createTrackDrawViewer(
          document.querySelector("#course"),
          window.options
        );
      },
      JSON.parse(readFileSync("demo/race-event/club.snapshot.json", "utf8"))
        .design
    );
    const buttons = page.locator(".viewer-views button");
    await buttons.first().waitFor();
    await page.waitForFunction(() => window.states.length > 0);
    assert.deepEqual(await page.evaluate(() => window.states[0]), {
      view: "2d",
      available3D: true,
    });
    const styles = () =>
      buttons.evaluateAll((nodes) =>
        nodes.map((node) => {
          const s = getComputedStyle(node);
          return [s.backgroundColor, s.padding, s.height, s.color];
        })
      );
    const before = await styles();
    assert.notEqual(before[0][0], before[1][0]);
    await page.addStyleTag({
      content: "button { background:white; padding:20px }",
    });
    assert.deepEqual(await styles(), before);
    for (const selector of [".konvajs-content", ".viewer-orbit canvas"]) {
      if (selector.includes("orbit")) await buttons.last().click();
      const surface = page.locator(selector);
      await surface.waitFor();
      if (selector.includes("orbit"))
        await page.waitForFunction(() => window.viewer.getState().cameraReady);
      await surface.hover();
      await page.mouse.wheel(0, 100);
      await page.waitForFunction(() => window.scrollY > 0);
      await page
        .locator(".viewer-wheel-hint", { hasText: "Scroll with Ctrl" })
        .waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      const cancelled = (keys) =>
        surface.evaluate(
          (node, keys) =>
            !node.dispatchEvent(
              new WheelEvent("wheel", {
                bubbles: true,
                cancelable: true,
                deltaY: 30,
                ...keys,
              })
            ),
          keys
        );
      assert.equal(await cancelled({ ctrlKey: true }), true);
      assert.equal(await cancelled({ metaKey: true }), true);
      for (const mode of ["full", "none", "page"]) {
        await page.evaluate(
          (interaction) =>
            window.viewer.update({ ...window.options, interaction }),
          mode
        );
        await page.locator('[data-interaction="' + mode + '"]').waitFor();
        if (mode === "none")
          assert.equal(
            await surface.evaluate(
              (node) => getComputedStyle(node).pointerEvents
            ),
            "none"
          );
        else assert.equal(await cancelled({}), mode === "full");
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() =>
      window.viewer.update({
        ...window.options,
        controls: false,
        flight: { autoplay: true, loop: true },
        camera: { rotate: true },
      })
    );
    await page.waitForFunction(
      () =>
        window.viewer.getState().flightAvailable &&
        window.viewer.camera.getPose()
    );
    assert.equal(
      await page.evaluate(() => window.viewer.getState().cameraMode),
      "orbit"
    );
    await page.evaluate(() => window.viewer.setLayers({ raceLine: false }));
    await page.waitForFunction(() => !window.viewer.getState().layers.raceLine);
    assert.equal(await page.evaluate(() => window.viewer.flight.play()), true);
    await page.waitForFunction(() => window.viewer.getState().timeSeconds > 0);
    await page.evaluate(() => window.viewer.setView("2d"));
    await page.waitForFunction(() => window.viewer.getState().view === "2d");
    const paused = await page.evaluate(() => window.viewer.getState());
    assert.equal(paused.cameraMode, "paused");
    await page.evaluate(() => window.viewer.setView("3d"));
    await page.waitForFunction(() => window.viewer.getState().cameraReady);
    assert.equal(
      await page.evaluate(() => window.viewer.getState().timeSeconds),
      paused.timeSeconds
    );
    const pose = { position: [10, 20, 30], target: [10, 0, 10] };
    assert.equal(
      await page.evaluate((p) => window.viewer.camera.setPose(p), pose),
      true
    );
    await page.waitForFunction(
      () => Math.abs(window.viewer.camera.getPose().position[1] - 20) < 0.001
    );
    assert.deepEqual(
      await page.evaluate(() => window.viewer.camera.getPose().target),
      pose.target
    );
    await page.evaluate(() => {
      window.viewer.on("error", (event) => {
        window.failure = event.code;
      });
      document
        .querySelector(".viewer-orbit canvas")
        .dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    });
    await page.waitForFunction(() => !window.viewer.getState().available3D);
    assert.equal(await page.evaluate(() => window.failure), "webgl-lost");
  } finally {
    await page.close();
  }
}
