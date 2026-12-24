import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function contrast(first, second, minimum) {
  function luminance(color) {
    const [r, g, b] = color.match(/\d+/g).map((channel) => {
      const c = Number(channel) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const a = luminance(first) + 0.05,
    b = luminance(second) + 0.05;
  assert.ok(
    Math.max(a, b) / Math.min(a, b) >= minimum,
    first + " against " + second
  );
}

export async function checkCompactToolbar(browser) {
  for (const hasTouch of [false, true]) {
    const page = await browser.newPage({
      hasTouch,
      viewport: { width: 720, height: 410 },
    });
    page.setDefaultTimeout(7500);
    try {
      await page.setContent(
        '<div id="course" style="width:320px;height:240px"></div>'
      );
      const dir = "packages/viewer/dist/static/trackdraw-viewer";
      await page.addStyleTag({ path: dir + ".css" });
      await page.addScriptTag({ path: dir + ".global.js" });
      await page.evaluate(
        (design) => {
          window.viewer = window.TrackDrawViewer.createTrackDrawViewer(
            document.querySelector("#course"),
            {
              design,
              view: "3d",
              controls: ["view", "flight", "camera", "scene", "fullscreen"],
              scenes: ["auto", "grid", "hall"],
              theme: "auto",
              flight: { speed: 1, loop: true },
            }
          );
        },
        JSON.parse(readFileSync("demo/race-event/club.snapshot.json", "utf8"))
          .design
      );
      const button = (name) => page.getByRole("button", { name, exact: true });
      const focused = async (locator) =>
        assert.ok(
          await locator.evaluate((el) => el === document.activeElement),
          String(locator)
        );
      const bar = page.locator("[data-viewer-toolbar]"),
        fly = button("Fly"),
        more = button("More options"),
        canvas = page.locator("[data-viewer-canvas]");
      await fly.waitFor();
      const box = await bar.boundingBox();
      assert.equal((await more.boundingBox()).height, hasTouch ? 44 : 36);
      assert.equal(box.y + box.height, 8 + 240 - 12);
      if (hasTouch) {
        await more.tap();
        await button("Fit track").tap();
        await fly.tap();
        await button("Pause").tap();
        await button("Resume").waitFor();
        continue;
      }
      assert.ok(box.width * box.height <= 320 * 240 * 0.12);
      for (const colorScheme of ["dark", "light"]) {
        await page.emulateMedia({ colorScheme });
        await page.locator('[data-theme="' + colorScheme + '"]').waitFor();
        const [surface, text, border, active, accent, label] =
          await bar.evaluate((el) => {
            const style = getComputedStyle(el),
              fly = getComputedStyle(el.querySelector(".viewer-fly"));
            return [
              style.backgroundColor,
              style.color,
              style.borderColor,
              getComputedStyle(el.querySelector("[aria-pressed=true]"))
                .backgroundColor,
              fly.backgroundColor,
              fly.color,
            ];
          });
        contrast(text, surface, 4.5);
        contrast(text, active, 4.5);
        contrast(label, accent, 4.5);
        contrast(border, surface, 3);
      }
      const bounds = await canvas.boundingBox();
      await button("2D").press("Enter");
      await focused(button("2D"));
      assert.deepEqual(await canvas.boundingBox(), bounds);
      await page
        .locator("#course")
        .evaluate((el) => (el.style.height = "180px"));
      await more.press("Enter");
      await page.keyboard.press("Tab");
      await focused(button("Fit track"));
      assert.ok(await button("View from above").isDisabled());
      assert.ok(await button("Rotate slowly").isDisabled());
      assert.ok(await page.getByRole("combobox").isDisabled());
      const menu = page.locator(".viewer-options");
      assert.ok((await menu.boundingBox()).y >= 8);
      await page.keyboard.press("Escape");
      await focused(more);
      await button("3D").press("Enter");
      await fly.waitFor();
      await fly.press("Enter");
      const pause = button("Pause");
      await pause.waitFor();
      await focused(pause);
      await page.waitForTimeout(3200);
      assert.equal(await bar.getAttribute("data-idle"), null);
      await page.keyboard.press("Enter");
      await button("Resume").waitFor();
      await page.keyboard.press("Tab");
      const slider = page.getByRole("slider");
      await focused(slider);
      const time = Number(await slider.inputValue());
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(
        (t) =>
          Math.abs(Number(document.querySelector("input").value) - t - 0.5) <
          0.001,
        time
      );
      assert.ok(
        Math.abs(Number(await slider.inputValue()) - time - 0.5) < 0.001
      );
      assert.ok(await slider.getAttribute("aria-valuetext"));
      assert.ok(await page.locator(".viewer-duration").isHidden());
      await page.keyboard.press("Escape");
      await focused(fly);
      await page
        .locator("#course")
        .evaluate((el) => (el.style.width = "640px"));
      await fly.click();
      await page.locator(".viewer-duration").waitFor();
      assert.ok((await bar.boundingBox()).width <= 560);
      await page.locator("[data-idle]").waitFor();
      assert.equal(
        (await page.locator(".viewer-progress").boundingBox()).height,
        3
      );
      await page.mouse.move(120, 50);
      await page.locator("[data-idle]").waitFor({ state: "detached" });
      assert.equal(await bar.getAttribute("data-idle"), null);
    } finally {
      await page.close();
    }
  }
}
