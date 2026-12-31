import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function checkPresets(page, base) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/playground");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = (name) => button(name).press("Enter");
  const options = () => new URL(page.url()).searchParams;
  const track = page.locator(".pg-track>button");
  const code = async () =>
    JSON.parse(await page.locator(".pg-code code").first().innerText());
  await track.click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  const valid = JSON.parse(
    readFileSync("demo/race-event/apex-finals.snapshot.json")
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
  const canvas = page.locator(".pg-stage canvas:visible").first();
  await canvas.waitFor();
  await track.click();
  valid.design.title = "Private track";
  await upload("private.json");
  await page.getByText("private.json", { exact: true }).waitFor();
  await canvas.waitFor();
  await track.click();
  delete valid.design.shapes;
  await upload("invalid.json");
  await page
    .getByRole("alert")
    .filter({ hasText: "design.shapes is missing" })
    .waitFor();
  assert.equal(await track.innerText(), "private.json");
  // The message sits in the picker, next to the file button.
  await page.locator(".pg-picker [role=alert]").waitFor();
  await press("Dismiss");
  await page.keyboard.press("Escape");
  await press("Controls");
  await canvas.waitFor();
  assert.equal(await track.innerText(), "private.json");
  assert.doesNotMatch(await page.locator(".pg-events").innerText(), /private/i);
  await press("Settings");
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
        (await page.locator(".pg-code pre").innerText()),
      /private/i
    );
  }
  await page.getByText(/Host the file on your own site/).waitFor();
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true })
    )
  );
  await page.getByText("Apex Circuit", { exact: true }).first().waitFor();
  await track.click();
  await page
    .locator(".pg-picker input")
    .setInputFiles("demo/race-event/apex-finals.snapshot.json");
  await page.getByText("apex-finals.snapshot.json", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Apex Circuit", { exact: true }).first().waitFor();
  await track.click();
  await page.getByRole("button", { name: /^No Race Line/ }).click();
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
  await press("Settings");
  await press("JSON");
  assert.deepEqual((await code()).flight, {
    autoplay: true,
    loop: true,
  });
  await track.click();
  await page.getByRole("button", { name: /^Technical Challenge/ }).click();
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
  assert.equal(await track.innerText(), "Technical Challenge");
  await press("Dark");
  await page.getByText("Theme changed", { exact: true }).waitFor();
  const saved = await code();
  await press("Controls");
  await page.reload();
  await page.getByText("Select a framed preset in Settings to fly.").waitFor();
  assert.equal(options().get("preset"), "transparent");
  await press("Settings");
  await press("JSON");
  assert.deepEqual(await code(), saved);
  assert.equal(await track.innerText(), "Technical Challenge");
  assert.equal(
    await button("Transparent").getAttribute("aria-pressed"),
    "true"
  );
  await page.getByText("1 setting changed", { exact: true }).waitFor();
  await press("Overview");
  assert.equal((await code()).showObstacleNumbers, true);
  await press("Clean");
  assert.equal((await code()).showObstacleNumbers, undefined);
  await press("Analysis");
  assert.equal((await code()).flight.speed, 3);
  await press("Interactive");
  assert.equal((await code()).scene3D, "daylight");
  assert.equal(await track.innerText(), "Technical Challenge");
  await press("Reset");
  assert.equal(await track.innerText(), "Apex Circuit");
  assert.equal(await button("JavaScript").getAttribute("aria-pressed"), "true");
  await checkEdits(page, press);
}

/** A changed setting and its code line up, and Undo takes one step back. */
async function checkEdits(page, press) {
  const marked = page.locator(".pg-code .changed");
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  const loop = page.getByRole("switch", { name: "Repeat" });
  const canvas = page.locator(".pg-stage canvas:visible").first();
  assert.equal(await marked.count(), 0);
  assert.equal(await undo.count(), 0);
  await loop.click();
  await page.getByText("Repeat changed", { exact: true }).waitFor();
  assert.match(
    await page.locator(".pg-row[data-changed]").innerText(),
    /Repeat/
  );
  assert.match(await marked.innerText(), /^\s*flight: \{\},\s*$/);
  const box = await marked.boundingBox();
  const panel = await page.locator(".pg-code pre").boundingBox();
  assert.ok(box.y >= panel.y && box.y + box.height <= panel.y + panel.height);
  await press("Clean");
  await page.getByText("Preset changed", { exact: true }).waitFor();
  await undo.click();
  await page.getByText("Repeat changed", { exact: true }).waitFor();
  assert.ok(!(await loop.isChecked()));
  await undo.click();
  assert.ok(await loop.isChecked());
  assert.equal(await undo.count(), 0);

  // Saving the angle keeps the running viewer and writes camera3D.
  await canvas.waitFor();
  const code = page.locator(".pg-code pre code");
  const angle = page.getByRole("button", { name: "Use this angle" });
  await page.waitForFunction(() =>
    [...document.querySelectorAll("button")].some(
      (b) => b.textContent === "Use this angle" && !b.disabled
    )
  );
  // The button can be enabled before the new scene listens to the mouse.
  // OrbitControls sets this inline style on its element once it does.
  await page
    .locator('.pg-stage .viewer-orbit[style*="touch-action: none"]')
    .waitFor();
  const before = await code.innerText();
  const { x, y, width, height } = await canvas.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 3);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 160, y + height / 3, { steps: 5 });
  await page.mouse.up();
  assert.equal(await code.innerText(), before);
  await canvas.evaluate((el) => (el.dataset.kept = "yes"));
  await angle.click();
  await page.getByText("Camera angle changed", { exact: true }).waitFor();
  assert.notEqual(await code.innerText(), before);
  assert.match(await marked.first().innerText(), /camera3D/);
  assert.equal(await canvas.getAttribute("data-kept"), "yes");
  await press("Clear");
  assert.equal(await code.innerText(), before);
  await press("Reset");
}
