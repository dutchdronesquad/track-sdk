import assert from "node:assert/strict";

export async function checkExamples(page, base) {
  const link = (name) => page.getByRole("link", { name, exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const width of [1440, 390]) {
    const phone = width === 390;
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + "/examples");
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
  await page.getByLabel(/Apex Finals/).check();
  await button("Publish").click();
  await page.getByRole("status").filter({ hasText: "Apex Finals" }).waitFor();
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
  await page.goto(base + "/examples");
  await link("Get the code").click();
  await page.getByRole("heading", { name: "What the page receives" }).waitFor();
  await page.goto(base + "/examples");
  await link("Open the example").click();
  await page.getByRole("heading", { name: "Lowland Open 2027" }).waitFor();
  await page.goto(base + "/examples");
  await page.getByRole("link", { name: /Livestream overlay/ }).click();
  await button("HTML").click();
  assert.match(
    await page.locator(".overlay-guide pre").nth(1).innerText(),
    /apex-finals.snapshot.json/
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Download the sample track").click(),
  ]);
  assert.equal(file.suggestedFilename(), "apex-finals.snapshot.json");
  const url = new URL(
    await link("Open in Playground").getAttribute("href"),
    base
  );
  assert.equal(
    JSON.parse(url.searchParams.get("options")).presentation,
    "transparent"
  );

  await button("Try the live overlay").click();
  const canvas = page.locator(".host-preview canvas:visible").first();
  await canvas.waitFor();
  await page.goto(base + "/examples");
  const cards = page.locator(".gallery-grid a");
  await cards.first().waitFor();
  const paths = await cards.evaluateAll((links) => links.map((a) => a.href));
  assert.equal(new Set(paths).size, 9);
  let article;
  for (const path of paths) {
    const id = new URL(path).searchParams.get("example");
    if (!id) continue;
    await page.goto(path);
    await canvas.waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
      id
    );
    if (id === "season") {
      await page.getByLabel("Round").selectOption("apex-circuit");
      await page.waitForFunction(() =>
        document
          .querySelector(".overlay-intro a")
          ?.href.includes("track=apex-circuit")
      );
    }
    if (id === "custom") {
      await button("Play").click();
      await button("Pause").click();
    }
    if (id === "analysis")
      await page
        .getByText(/m climb/)
        .first()
        .waitFor();
    const open = link("Open in Playground");
    const settings = new URL(await open.getAttribute("href"), base)
      .searchParams;
    assert.equal(
      settings.get("track"),
      id === "season" ? "apex-circuit" : "apex-finals"
    );
    if (id === "article") {
      await page.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (text) => {
              window.exampleScript = text;
            },
          },
        })
      );
      await page
        .locator(".overlay-guide > div:last-child")
        .getByRole("button", { name: "Copy", exact: true })
        .first()
        .click();
      article = await page.evaluate(() => window.exampleScript);
      assert.match(article, /apex-finals.snapshot.json/);
      const old = await canvas.elementHandle();
      await open.click();
      await page.locator(".pg-stage canvas:visible").first().waitFor();
      assert.equal(
        new URL(page.url()).searchParams.get("track"),
        "apex-finals"
      );
      assert.equal(
        JSON.parse(new URL(page.url()).searchParams.get("options"))
          .showRaceLineCurtain,
        false
      );
      await old.dispose();
    }
  }
  await page.goto(base + "/examples?recipe=embed");
  await page.locator(".recipe-mount canvas:visible").first().waitFor();
  await page.goto(base + "/showcase");
  await page.locator("canvas:visible").first().waitFor();
  return article;
}
