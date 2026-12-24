import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTrackDrawClient } from "@trackdraw/viewer/server";
import {
  createEventPage,
  prepareEvent,
  readEvent,
} from "../../examples/cms.mjs";

test("the CMS keeps an approved version while a linked event follows edits", async () => {
  const sample = JSON.parse(
    readFileSync(
      new URL("../fixtures/viewer-1.0.1.json", import.meta.url),
      "utf8"
    )
  );
  let reads = 0;
  const client = createTrackDrawClient({
    apiKey: "example",
    fetch: async () => {
      reads++;
      return Response.json({
        meta: { api_version: "v1" },
        data: {
          ...sample,
          type: "viewer_snapshot",
          source: { type: "project", id: "private-project" },
        },
      });
    },
  });
  const draft = {
    version: 1,
    source: { type: "project", projectId: "private-project" },
    options: { scene3D: "alkmaar", showRaceLineCurtain: false },
  };
  const pinned = await prepareEvent(client, draft);
  const linked = await prepareEvent(client, draft, { pin: false });
  const original = sample.design.title;
  sample.design.title = "Revised";
  const frozen = await readEvent(pinned.record, {
    loadSnapshot: async (id) => {
      assert.equal(id, pinned.snapshot.snapshotId);
      return JSON.parse(JSON.stringify(pinned.snapshot));
    },
  });
  assert.equal(reads, 2);
  assert.equal(frozen.source.design.title, original);
  assert.equal(frozen.showRaceLineCurtain, false);
  assert.deepEqual(frozen, pinned.preview);
  const latest = await readEvent(linked.record, { client });
  assert.equal(reads, 3);
  assert.equal(latest.source.design.title, "Revised");
  assert.equal(JSON.stringify(latest).includes("private-project"), false);
});

test("the event page publishes only approved refreshes and survives project removal", async () => {
  const sample = JSON.parse(
    readFileSync(
      new URL("../fixtures/viewer-1.0.1.json", import.meta.url),
      "utf8"
    )
  );
  const meta = { api_version: "v1" };
  const project = {
    type: "project",
    id: "private-project",
    title: "Circuit",
    field: { width: 60, height: 40, unit: "m" },
    shape_count: 1,
    created_at: sample.design.updatedAt,
    updated_at: sample.design.updatedAt,
  };
  let status = 200;
  let reads = 0;
  const client = createTrackDrawClient({
    apiKey: "private-key",
    fetch: async (url) => {
      if (new URL(url).pathname.endsWith("/projects"))
        return Response.json({
          meta,
          data: [project],
          pagination: { limit: 25, next_cursor: null, has_more: false },
        });
      reads++;
      assert.ok(url.endsWith("/projects/private-project/viewer-snapshot"));
      if (status !== 200)
        return new Response(null, { status, headers: { "Retry-After": "30" } });
      return Response.json({
        meta,
        data: {
          ...sample,
          type: "viewer_snapshot",
          source: { type: "project", id: project.id },
        },
      });
    },
  });
  const event = createEventPage(client);
  const { projects } = await event.list({ limit: 25 });
  const draft = {
    version: 1,
    source: { type: "project", projectId: projects[0].id },
    options: {
      view: "3d",
      controls: ["flight", "fullscreen"],
      theme: "auto",
      scenes: ["grid"],
    },
  };
  const first = await event.preview(draft);
  assert.equal((await event.serve()).status, 404);
  first.approve();
  const original = await (await event.serve()).json();
  assert.deepEqual(original, first.preview);
  sample.design.title = "Revised";
  const updated = await event.refresh();
  assert.equal(updated.preview.source.design.title, "Revised");
  assert.deepEqual(await (await event.serve()).json(), original);
  updated.preview.source.design.title = "Unapproved";
  updated.approve();
  assert.throws(() => first.approve(), /Review/);
  const live = createEventPage(client);
  (await live.preview(draft, { pin: false })).approve();
  assert.equal((await live.serve()).status, 200);
  for (status of [403, 404]) {
    await assert.rejects(event.refresh(), { status });
    const before = reads;
    const page = await event.serve();
    assert.equal(reads, before);
    assert.equal(page.headers.get("cache-control"), "no-store");
    const options = await page.json();
    assert.equal(options.source.design.title, "Revised");
    assert.notEqual(options.source.snapshotId, original.source.snapshotId);
    assert.equal(options.theme, "auto");
    assert.doesNotMatch(JSON.stringify(options), /private-project|private-key/);
    const missing = await live.serve();
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), "Track unavailable");
  }
  status = 429;
  await assert.rejects(live.serve(), { status: 429, retryAfterSeconds: 30 });
});
