import assert from "node:assert/strict";
export async function checkPresets(page, base) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/playground");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = (name) => button(name).press("Enter");
  const options = () => new URL(page.url()).searchParams;
  const track = page.getByRole("combobox", { name: "Track", exact: true });
  const code = async () =>
    JSON.parse(await page.locator(".pg-code code").first().innerText());
  await press("Event screen");
  await press("Controls");
  await page
    .locator(".pg-state")
    .filter({ hasText: /cameraMode\s*"flight"/ })
    .waitFor();
  await press("Configure");
  await press("JSON");
  assert.deepEqual((await code()).flyThrough, {
    autoplay: true,
    loop: true,
    showControls: false,
  });
  await track.selectOption("technical");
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
  assert.equal(await track.inputValue(), "technical");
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
  assert.equal(await track.inputValue(), "technical");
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
  assert.equal((await code()).flyThrough.speedMps, 3);
  await press("Interactive");
  assert.equal((await code()).scene3D, "alkmaar");
  assert.equal(await track.inputValue(), "technical");
  await press("Reset");
  assert.equal(await track.inputValue(), "harbour");
  assert.equal(await button("JavaScript").getAttribute("aria-pressed"), "true");
}
