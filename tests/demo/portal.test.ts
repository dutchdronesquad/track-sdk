import { describe, it, expect } from "vitest";
import { transform } from "esbuild";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import {
  cmsRecord,
  eventSnapshot,
  layouts,
  playgroundPath,
  readPlayground,
  snippets,
  startingOptions,
} from "../../demo/portal-model";

describe("developer portal", () => {
  it("round-trips the chosen layout and settings without reviving disabled playback", () => {
    const options = {
      ...startingOptions,
      flyThrough: undefined,
      showScenePicker: true,
      theme: "dark" as const,
    };
    const url = new URL(
      playgroundPath("technical", options),
      "https://demo.invalid"
    );
    const restored = readPlayground(url.search);
    expect(restored.invalid).toBe(false);
    expect(restored.layout).toBe(layouts[1]);
    expect(restored.options).toEqual(options);
    expect(restored.options.flyThrough).toBeUndefined();
  });
  it("rejects malformed, oversized and non-display options", () => {
    for (const value of [
      "{",
      "x".repeat(3001),
      '{"source":"https://example.com"}',
      '{"apiKey":"test"}',
      '{"flyThrough":{"speedMps":90}}',
    ]) {
      const state = readPlayground("?options=" + encodeURIComponent(value));
      expect(state.invalid).toBe(true);
      expect(state.options).toEqual(startingOptions);
    }
  });
  it("generates valid framework, script and options examples for the same display", async () => {
    const options = {
      ...startingOptions,
      flyThrough: { raceLineId: "</script>" },
      showRaceLineCurtain: false,
    };
    const code = snippets(options);
    expect(JSON.parse(code.JSON)).toEqual(options);
    expect(code.HTML.match(/<\/script>/g)).toHaveLength(2);
    for (const source of [
      code.JavaScript,
      code.React,
      code.HTML.split('type="module">')[1].split("</script>")[0],
    ]) {
      expect(source).toContain('"showRaceLineCurtain": false');
      expect(source).toContain("./track.snapshot.json");
      await expect(
        transform(source, { loader: "jsx", target: "es2022" })
      ).resolves.toHaveProperty("code");
    }
  });
  it("uses the stored content identity for pinned layouts and a project reference for linked layouts", () => {
    for (const track of layouts) {
      const { snapshot, record } = cmsRecord(track, startingOptions, true);
      expect(record.source).toEqual({
        type: "snapshot",
        snapshotId: getViewerSnapshotId(snapshot),
      });
      expect(cmsRecord(track, startingOptions, false).record.source).toEqual({
        type: "project",
        projectId: track.id,
      });
      expect(record.options).toEqual(startingOptions);
    }
  });
});
it("only shows simulated source edits on linked events", () => {
  for (const layout of layouts) {
    const pin = cmsRecord(layout, startingOptions, true);
    const linked = cmsRecord(layout, startingOptions, false);
    expect(eventSnapshot(pin, true)).toBe(pin.snapshot);
    expect(eventSnapshot(linked, true).design.shapes).not.toEqual(
      layout.design.shapes
    );
    expect(eventSnapshot(linked, false)).toBe(linked.snapshot);
  }
});
