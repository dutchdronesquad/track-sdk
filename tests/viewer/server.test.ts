import { it, expect, vi } from "vitest";
import {
  createTrackDrawClient,
  resolvePresentation,
  TrackDrawApiError,
} from "@trackdraw/viewer/server";
import { parsePresentation } from "@trackdraw/schema/presentation";
import { snapshotFixture } from "../helpers/snapshot";

const track = snapshotFixture();
const key = "test-only-secret";
const meta = { api_version: "v1" };
const project = {
  type: "project",
  id: "race-01",
  title: "Race",
  field: { width: 60, height: 40, unit: "m" },
  created_at: track.design.updatedAt,
  updated_at: track.design.updatedAt,
  shape_count: 1,
};
const source = { type: "project", projectId: project.id };
const data = {
  ...JSON.parse(
    JSON.stringify(track).replace(/"([a-zA-Z]+)":/g, (key) =>
      key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase())
    )
  ),
  type: "viewer_snapshot",
  source: { type: "project", id: project.id },
};
const config = {
  version: 1,
  source,
  options: {
    initialView: "3d",
    scene3D: "alkmaar",
    showRaceLineCurtain: false,
    flyThrough: { showControls: false, speedMps: 7 },
  },
};
const page = {
  meta,
  data: [project],
  pagination: { limit: 1, has_more: true, next_cursor: "cmFjZS0wMQ" },
};
function client(body: unknown) {
  return createTrackDrawClient({
    apiKey: key,
    fetch: async () => Response.json(body),
  }).projects;
}

it("validates the CMS record independently of the track and runtime state", () => {
  expect(parsePresentation({ version: 1, source })).toEqual({
    version: 1,
    source,
    options: {},
  });
  expect(parsePresentation(JSON.parse(JSON.stringify(config)))).toEqual(config);
  for (const invalid of [
    { ...config, version: 2 },
    { ...config, apiKey: key },
    { ...config, source: { ...source, teamId: "other" } },
    { ...config, source: { type: "url", url: "https://example.com" } },
  ])
    expect(() => parsePresentation(invalid)).toThrow(/Invalid/);
  for (const options of [
    { signal: {} },
    { assetsBaseUrl: "https://example.com" },
    { scene3D: "unknown" },
    { flyThrough: { speedMps: 41 } },
    { flyThrough: { apiKey: key } },
    { camera3D: { position: [1, 2], target: [0, 0, 0] } },
    { presentation: "transparent", flyThrough: {} },
  ])
    expect(() => parsePresentation({ ...config, options })).toThrow(/Invalid/);
});

it("loads a team page, metadata and live CMS preview using only authenticated GET requests", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(page))
    .mockResolvedValueOnce(
      Response.json({ meta, data: { ...project, revision: 8 } })
    )
    .mockResolvedValueOnce(Response.json({ meta, data }));
  const { projects } = createTrackDrawClient({
    apiKey: key,
    teamId: "club-1",
    fetch: request,
  });
  expect(await projects.list({ limit: 1, cursor: "abc" })).toMatchObject({
    projects: [{ id: project.id, shapeCount: 1 }],
    hasMore: true,
    nextCursor: "cmFjZS0wMQ",
  });
  expect(await projects.get(project.id)).toMatchObject({
    revision: 8,
    updatedAt: project.updated_at,
  });
  const result = await resolvePresentation(config, {
    project: projects.viewerSnapshot,
  });
  expect(result).toEqual({ source: track, ...config.options });
  expect(JSON.stringify(result)).not.toContain(project.id);
  expect(JSON.stringify(result)).not.toContain(key);
  expect(request.mock.calls.map(([url]) => String(url))).toEqual(
    [
      "?limit=1&cursor=abc&team_id=club-1",
      "/race-01?team_id=club-1",
      "/race-01/viewer-snapshot?team_id=club-1",
    ].map((path) => "https://trackdraw.app/api/v1/projects" + path)
  );
  for (const [, init] of request.mock.calls)
    expect(init).toMatchObject({
      method: "GET",
      redirect: "error",
      cache: "no-store",
      credentials: "omit",
      headers: { Authorization: "Bearer " + key },
    });
});

it("pins content by identity, never falls back to live data and rejects tampering", async () => {
  const record = {
    ...config,
    source: { type: "snapshot", snapshotId: track.snapshotId },
  };
  const project = vi.fn();
  const snapshot = vi.fn().mockResolvedValue(track);
  expect(await resolvePresentation(record, { project, snapshot })).toEqual({
    ...config.options,
    source: track,
  });
  expect(snapshot).toHaveBeenCalledWith(track.snapshotId);
  await expect(resolvePresentation(record, { project })).rejects.toThrow(
    /loader/
  );
  await expect(
    resolvePresentation(record, {
      project,
      snapshot: async () => ({
        ...track,
        design: { ...track.design, title: "changed" },
      }),
    })
  ).rejects.toThrow(/pinned/);
  expect(project).not.toHaveBeenCalled();
});
it("rejects malformed or mismatched REST responses", async () => {
  for (const value of [
    null,
    {},
    { meta, data: { ...data, source: { type: "project", id: "other" } } },
    { meta, data: { ...data, design: null } },
  ])
    await expect(
      client(value).viewerSnapshot(project.id)
    ).rejects.toMatchObject({ code: "invalid_response" });
  await expect(
    client({ meta, data: { ...project, revision: 1 } }).get("other")
  ).rejects.toThrow(TrackDrawApiError);
  await expect(
    client({
      ...page,
      pagination: { ...page.pagination, next_cursor: null },
    }).list()
  ).rejects.toMatchObject({ code: "invalid_response" });
});
it("keeps personal keys scoped, rejects bad paths and cancels before sending", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(page));
  const { projects } = createTrackDrawClient({ apiKey: key, fetch: request });
  for (const id of ["..", "../me", "id?team_id=other", "%2f", ""])
    await expect(projects.get(id)).rejects.toThrow(RangeError);
  await expect(projects.list({ limit: 101 })).rejects.toThrow(RangeError);
  await expect(projects.list({ cursor: "?" })).rejects.toThrow(RangeError);
  await expect(
    projects.list({ signal: AbortSignal.abort() })
  ).rejects.toMatchObject({ name: "AbortError" });
  await projects.list();
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0][0]).toBe(
    "https://trackdraw.app/api/v1/projects?limit=50"
  );
});
it("bounds downloads and reports sanitized errors including retry hints", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response(key, { status: 429, headers: { "retry-after": "7" } })
    )
    .mockRejectedValueOnce(Error(key))
    .mockResolvedValueOnce(new Response(new Uint8Array(8_000_001)));
  const { projects } = createTrackDrawClient({ apiKey: key, fetch: request });
  for (const expected of [
    { code: "http", status: 429, retryAfterSeconds: 7 },
    { code: "network" },
    { code: "too_large" },
  ]) {
    const err = await projects.list().catch((e) => e);
    expect(err).toBeInstanceOf(TrackDrawApiError);
    expect(err).toMatchObject(expected);
    expect(String(err) + JSON.stringify(err)).not.toContain(key);
  }
});
it("aborts pending requests on timeout and caller cancellation", async () => {
  const request: typeof fetch = (_, init) =>
    new Promise((_, reject) =>
      init?.signal?.addEventListener("abort", () => reject(Error(key)))
    );
  const { projects } = createTrackDrawClient({
    apiKey: key,
    fetch: request,
    timeoutMs: 10,
  });
  await expect(projects.list()).rejects.toMatchObject({ code: "timeout" });
  const abort = new AbortController();
  const pending = projects.list({ signal: abort.signal });
  abort.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
});
