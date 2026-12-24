import assert from "node:assert/strict";

export async function checkRace(page, base) {
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(base + "/integrations");
  await page.getByRole("link", { name: "Open the race event" }).click();
  const canvas = page.locator(".race-track canvas:visible").first();
  await canvas.waitFor();
  await click("Backend");
  await page
    .getByRole("checkbox", { name: "Let the next TrackDraw request fail" })
    .check();
  await click("Management");
  await click("Publish revision 12");
  await page
    .getByRole("alert")
    .filter({ hasText: "still unpublished" })
    .waitFor();
  await page.getByLabel("Harbour Loop", { exact: true }).check();
  await page.getByLabel("Breakwater Final", { exact: true }).check();
  await click("Publish revision 12");
  await click("Simulate a track edit");
  await click("Simulate failed refresh");
  await page
    .getByRole("alert")
    .filter({ hasText: "Visitors still see revision 12" })
    .waitFor();
  await click("Backend");
  await page
    .locator(".race-backend li")
    .first()
    .getByText("Timed out after 10 s")
    .waitFor();
  assert.equal(await page.getByText("Timed out after 10 s").count(), 2);
  await click("EventPolicy.php");
  await page
    .locator(".race-backend pre")
    .first()
    .filter({ hasText: "public function view" })
    .waitFor();
  const excerpt = JSON.parse(
    await page.locator(".race-backend pre").last().innerText()
  );
  assert.deepEqual(
    excerpt.tracks.map((t) => t.round),
    ["final"]
  );
  await click("Inertia props");
  const props = JSON.parse(
    await page.locator(".race-backend pre").last().innerText()
  );
  assert.deepEqual(
    props.tracks.map((t) => t.revision),
    [8, 12]
  );
  await click("Frontend");
  await canvas.waitFor();
  await page.getByText(/This page shows revision 12/).waitFor();
  await page.getByText(/119 m per lap/).waitFor();
  assert.equal(
    (await page.locator(".race-track .lab-screen").boundingBox()).height,
    300
  );
  const poster = page.locator(".race-track .viewer-poster");
  await poster.waitFor();
  await canvas.hover();
  await page.mouse.wheel(0, -120);
  await poster.waitFor({ state: "detached" });
  await click("Fly the final");
  await page.getByRole("button", { name: "Stop flight" }).waitFor();
  const previous = await canvas.elementHandle();
  await click("Qualifying");
  await canvas.waitFor();
  assert.equal(await previous.evaluate((el) => el.isConnected), false);
  await previous.dispose();
  await page.getByText(/This page shows revision 8/).waitFor();
  await click("2D");
  await page
    .locator(".race-controls button[aria-pressed=true]")
    .filter({ hasText: "2D" })
    .waitFor();
  await click("Loading");
  const source = await page.locator("#react-example code").textContent();
  await click("Management");
  await page.locator(".failed button").click();
  await page.getByText(/Visitors see Breakwater Final, revision 13/).waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390
  );
  return (
    source +
    '\nimport { createRoot } from "react-dom/client";createRoot(document.body.appendChild(document.createElement("main"))).render(<Event {...' +
    JSON.stringify(props) +
    "} />);"
  );
}
