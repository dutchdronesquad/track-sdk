import assert from "node:assert/strict";

// Landmark coordinates from Home and Home-Phone. Avoid pixel snapshots of the
// live WebGL canvas and platform-dependent font antialiasing.
export async function checkHomeLayout(page) {
  for (const [width, theme] of [
    [1440, "light"],
    [390, "dark"],
  ]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    const phone = width === 390;
    const scene = phone ? "hall" : "daylight";
    await page.locator(".live-demo code").filter({ hasText: scene }).waitFor();
    const url = new URL(
      await page.locator(".live-demo .lab-between a").getAttribute("href"),
      page.url()
    );
    assert.equal(
      url.searchParams.get("track"),
      phone ? "harbour" : "breakwater"
    );
    assert.equal(JSON.parse(url.searchParams.get("options")).scene3D, scene);
    const header = page.locator(".portal-nav");
    assert.equal(
      await header.evaluate((el) => getComputedStyle(el).borderBottomWidth),
      "0px"
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width
    );
    // The smaller footer artwork from #116 supersedes the original mockups.
    assert.equal(
      await page
        .locator(".portal-footer.trail")
        .evaluate((el) => getComputedStyle(el, "::after").height),
      phone ? "150px" : "250px"
    );
    const bounds = async (selector, expected) => {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box, selector);
      for (const [key, value] of Object.entries(expected))
        assert.ok(
          Math.abs(box[key] - value) < 1,
          selector +
            " " +
            key +
            " at " +
            width +
            "px expected " +
            value +
            " got " +
            box[key]
        );
    };
    await bounds(".portal-nav", { height: phone ? 60 : 64 });
    await bounds(
      ".portal-nav .portal-brand",
      phone
        ? { x: 20, y: 20, width: 182, height: 20 }
        : { x: 100, y: 21, width: 200, height: 22 }
    );
    await bounds(
      ".portal-nav .docs-search",
      phone
        ? { x: 294, y: 8, width: 44, height: 44 }
        : { x: 1016, y: 13, width: 210, height: 38 }
    );
    if (phone) await bounds(".menu-toggle", { x: 338, y: 8, width: 44 });
    else await bounds(".portal-nav nav", { x: 340, width: 340 });
    await bounds(".course-hero h1", { y: phone ? 76 : 128 });
    await bounds(
      ".starter",
      phone
        ? { x: 20, y: 243, width: 350, height: 251 }
        : { x: 100, y: 339, width: 560, height: 239 }
    );
    await bounds(
      ".live-demo .lab-screen",
      phone
        ? { x: 20, y: 1130, width: 350, height: 280 }
        : { x: 100, y: 927, width: 1240, height: 560 }
    );
  }
}
