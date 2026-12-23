import assert from "node:assert/strict";

export async function checkExamples(page, base) {
  const link = (name) => page.getByRole("link", { name, exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const width of [1440, 390]) {
    const phone = width === 390;
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + "/develop");
    const cards = page.locator(".gallery-grid a");
    await cards.first().waitFor();
    assert.equal(await cards.count(), 9);
    const image = page.locator(".featured-race img");
    assert.equal((await image.boundingBox()).height, phone ? 228 : 507);
    await button(phone ? "Event" : "Run an event").click();
    assert.equal(await cards.count(), 3);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width
    );
    await page.goto(base + "/integrations");
    await page.locator(".race-picture img").waitFor();
    assert.equal(
      (await page.locator(".race-picture img").boundingBox()).width,
      phone ? 350 : 668
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width
    );
  }
  await page.getByLabel(/Breakwater Final/).check();
  await button("Publish").click();
  await page
    .getByRole("status")
    .filter({ hasText: "Breakwater Final" })
    .waitFor();
  await button("TypeScript").first().click();
  assert.match(
    await page.locator(".method-examples pre").first().innerText(),
    /privateStore.put/
  );
  await page.getByLabel(/Latest version/).check();
  assert.match(
    await page.locator(".method-examples pre").last().innerText(),
    /viewDrafts/
  );
  await page.goto(base + "/develop");
  await link("Get the code").click();
  await page.getByRole("heading", { name: "What the page receives" }).waitFor();
  await page.goto(base + "/develop");
  await link("Open the example").click();
  await page.getByRole("heading", { name: "Lowland Open 2027" }).waitFor();
  await page.goto(base + "/develop");
  await page.getByRole("link", { name: /Livestream overlay/ }).click();
  await button("HTML").click();
  assert.match(
    await page.locator(".overlay-guide pre").nth(1).innerText(),
    /breakwater.snapshot.json/
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Download the sample track").click(),
  ]);
  assert.equal(file.suggestedFilename(), "breakwater.snapshot.json");
  const url = new URL(
    await link("Open in Playground").getAttribute("href"),
    base
  );
  assert.equal(
    JSON.parse(url.searchParams.get("options")).presentation,
    "transparent"
  );
}
