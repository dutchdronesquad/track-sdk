import { expect, it, vi } from "vitest";
import worker from "../../demo/worker";

const legacy = "https://viewer.trackdraw.app";
const portal = "https://developers.trackdraw.app";

it.each([
  [legacy + "/", portal + "/"],
  [legacy + "/develop?recipe=controls", portal + "/examples?recipe=controls"],
  [legacy + "/develop/", portal + "/examples"],
  [portal + "/develop.html", portal + "/examples"],
  [portal + "/develop?example=flight", portal + "/examples?example=flight"],
  [
    legacy + "/docs/backend?a=1&a=02&url=x%2Fy",
    portal + "/docs/backend?a=1&a=02&url=x%2Fy",
  ],
  [legacy + "//other.test/file.zip", portal + "//other.test/file.zip"],
  ["http://localhost:8787/develop", "http://localhost:8787/examples"],
])("redirects %s in one hop", async (from, to) => {
  const fetch = vi.fn();
  const response = await worker.fetch(new Request(from), { ASSETS: { fetch } });
  expect(response.status).toBe(308);
  expect(response.headers.get("location")).toBe(to);
  expect(fetch).not.toHaveBeenCalled();
});

it.each(["/examples", "/developer", "/docs/backend", "/assets/file.js"])(
  "leaves %s to Static Assets",
  async (path) => {
    const request = new Request(portal + path);
    const asset = new Response();
    const fetch = vi.fn().mockResolvedValue(asset);
    expect(await worker.fetch(request, { ASSETS: { fetch } })).toBe(asset);
    expect(fetch).toHaveBeenCalledWith(request);
  }
);
