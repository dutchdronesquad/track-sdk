import assert from "node:assert/strict";

// Coordinates from the Docs, Docs-Phone and Archives designs.
export async function checkDocsLayout(page, base) {
  async function check(selector, expected) {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box, selector);
    for (const [key, value] of Object.entries(expected)) {
      assert.ok(
        Math.abs(box[key] - value) < 1,
        selector + " " + key + " expected " + value + " got " + box[key]
      );
    }
  }
  for (const width of [1440, 390]) {
    const phone = width === 390;
    await page.setViewportSize({ width, height: phone ? 844 : 900 });
    await page.evaluate(() => document.fonts.ready);
    await check(".portal-nav", { height: phone ? 61 : 64 });
    await check(
      ".overview h1",
      phone
        ? { x: 20, y: 139, width: 350, height: 34 }
        : { x: 372, y: 106, width: 968, height: 45 }
    );
    await check(
      ".docs-start h2",
      phone ? { x: 40, y: 482 } : { x: 404, y: 252 }
    );
    await check(
      ".docs-start pre",
      phone ? { x: 41, y: 588, width: 308 } : { x: 405, y: 358, width: 502 }
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width
    );
    await page.evaluate(() =>
      window.scrollTo({ top: 320, behavior: "instant" })
    );
    await page.keyboard.press("/");
    await page.getByRole("combobox", { name: "Search docs" }).fill("curtain");
    await check(
      ".search-panel",
      phone ? { x: 14, y: 14, width: 362 } : { x: 380, y: 110, width: 682 }
    );
    await page.keyboard.press("Escape");
    await page.locator(".search-panel").waitFor({ state: "hidden" });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    if (phone) {
      assert.equal(
        await page
          .locator(".guide aside button strong")
          .evaluate((el) => getComputedStyle(el).fontSize),
        "16px"
      );
    } else {
      await check("#docs-menu [aria-current]", { x: 88, y: 98, width: 224 });
      await page.goto(base + "/docs/archives");
      await page.evaluate(() => document.fonts.ready);
      await check(".guide h1", { x: 372, y: 106, width: 732 });
      await check(".guide > nav strong", { x: 1164, y: 112, width: 176 });
      await page.goto(base + "/docs", { waitUntil: "networkidle" });
    }
  }
}
