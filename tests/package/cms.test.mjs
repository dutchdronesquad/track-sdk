import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTrackDrawClient } from "@trackdraw/viewer/server";
import { prepareEvent, readEvent } from "../../examples/cms.mjs";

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
