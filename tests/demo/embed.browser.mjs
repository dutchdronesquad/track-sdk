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
  } finally {
    await page.close();
  }
}
