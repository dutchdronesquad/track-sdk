import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function checkPresets(page, base) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(0, 0);
  await page.goto(base + "/playground");
  const poster = page.locator(".pg-stage .viewer-poster");
  await poster.waitFor();
  await poster.evaluate((image) => image.decode());
  assert.deepEqual(
    await poster.boundingBox(),
    await page.locator(".pg-stage .viewer-mount").boundingBox()
  );
  await page.locator(".pg-stage").hover();
  await poster.waitFor({ state: "detached" });
  await page.mouse.move(0, 0);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = (name) => button(name).press("Enter");
  const options = () => new URL(page.url()).searchParams;
  const track = page.locator(".pg-track>button");
  const code = async () =>
    JSON.parse(await page.locator(".pg-code code").first().innerText());
  await press("Reset");
  await poster.waitFor();
  await track.click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  const valid = JSON.parse(
    readFileSync("demo/race-event/breakwater.snapshot.json")
  );
  const upload = (name) =>
    page.locator(".pg-picker input").setInputFiles({
      name,
      buffer: Buffer.from(JSON.stringify(valid)),
      mimeType: "application/json",
    });
  await page.setViewportSize({ width: 1440, height: 900 });
  await track.click();
  await upload("sample.json");
  await poster.waitFor();
  const canvas = page.locator(".pg-stage canvas:visible").first();
  await canvas.waitFor();
  await track.click();
  await page.getByRole("dialog").waitFor();
  await canvas.waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await canvas.waitFor();
  await track.click();
  valid.design.title = "Private track";
  await upload("private.json");
  await page.getByText("private.json", { exact: true }).waitFor();
  await canvas.waitFor();
  assert.equal(await poster.count(), 0);
  await track.click();
  delete valid.design.shapes;
  await upload("invalid.json");
  await page
    .getByRole("alert")
    .filter({ hasText: "design.shapes is missing" })
    .waitFor();
  assert.equal(await track.innerText(), "private.json");
  await press("Dismiss");
  await page.keyboard.press("Escape");
  await press("Controls");
  await canvas.waitFor();
  assert.equal(await track.innerText(), "private.json");
  assert.doesNotMatch(await page.locator(".pg-events").innerText(), /private/i);
  await press("Configure");
  await track.click();
  await page.locator(".pg-picker input").setInputFiles({
    name: "broken.zip",
    buffer: Buffer.from("invalid"),
    mimeType: "application/zip",
  });
  await page
    .getByRole("alert")
    .filter({ hasText: "previous track is still loaded" })
    .waitFor();
  assert.equal(await track.innerText(), "private.json");
  await page.keyboard.press("Escape");
  for (const format of ["HTML", "JSON", "React", "JavaScript"]) {
    await press(format);
    assert.doesNotMatch(
      decodeURIComponent(page.url()) +
        (await page.locator(".pg-code code").innerText()),
      /private/i
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText(/Host the file on your own site/).waitFor();
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true })
    )
  );
  await page.getByText("Harbour Loop", { exact: true }).first().waitFor();
  await track.click();
  await page
    .locator(".pg-picker input")
    .setInputFiles("demo/race-event/breakwater.snapshot.json");
  await page.getByText("breakwater.snapshot.json", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Harbour Loop", { exact: true }).first().waitFor();
  await track.click();
  await page.getByRole("button", { name: /No Race Line/ }).click();
  await page.getByText(/No playable race line/).waitFor();
  await press("Reset");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await press("Event screen");
  await press("Controls");
  await page
    .locator(".pg-state")
    .filter({ hasText: /cameraMode\s*"flight"/ })
    .waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await press("Configure");
  await press("JSON");
  assert.deepEqual((await code()).flight, {
    autoplay: true,
    loop: true,
  });
  await track.click();
  await press("Sample tracks");
  await press("Technical final");
  await press("Transparent");
  const overlay = page.locator('.lab-screen [data-presentation="transparent"]');
  await overlay.waitFor();
  assert.equal(
    await overlay.evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgba(0, 0, 0, 0)"
  );
  assert.deepEqual(await code(), {
    presentation: "transparent",
    showResetControl: false,
  });
  assert.equal(await track.innerText(), "Technical final");
  await page.getByText("Buttons", { exact: true }).click();
  await press("Dark");
  await page.getByText(/You changed 1 setting\./).waitFor();
  const saved = await code();
  await press("Controls");
  await page.reload();
  await page.getByText("Select a framed preset in Configure to fly.").waitFor();
  assert.equal(options().get("preset"), "transparent");
  await press("Configure");
  await press("JSON");
  assert.deepEqual(await code(), saved);
  assert.equal(await track.innerText(), "Technical final");
  assert.equal(
    await button("Transparent").getAttribute("aria-pressed"),
    "true"
  );
  await page.getByText(/You changed 1 setting\./).waitFor();
  await press("Overview");
  assert.equal((await code()).showObstacleNumbers, true);
  await press("Clean");
  assert.equal((await code()).showObstacleNumbers, undefined);
  await press("Analysis");
  assert.equal((await code()).flight.speed, 3);
  await press("Interactive");
  assert.equal((await code()).scene3D, "alkmaar");
  assert.equal(await track.innerText(), "Technical final");
  await press("Reset");
  assert.equal(await track.innerText(), "Harbour Loop");
  assert.equal(await button("JavaScript").getAttribute("aria-pressed"), "true");
}
