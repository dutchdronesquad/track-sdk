import {
  presets,
  changedSettings,
  selectedPreset,
} from "../../demo/playground-presets";
import { describe, it, expect } from "vitest";
import { transform } from "esbuild";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import {
  cmsRecord,
  displayOptions,
  eventSnapshot,
  formatOptions,
  layouts,
  playgroundPath,
  readPlayground,
  quickStart,
  settingLines,
  snippets,
  startingOptions,
} from "../../demo/portal-model";

describe("developer portal", () => {
  it("opens the live example in Playground and keeps preview controls out of the npm starter", () => {
    const { preview, playground, track, code } = quickStart;
    const { source, ...options } = preview;
    const state = readPlayground(
      new URL(playground, "https://example.org").search
    );
    expect(state.invalid).toBe(false);
    expect(state.layout).toBe(track);
    expect(state.options).toEqual(displayOptions(options));
    expect(source.design.title).toBe(track.design.title);
    expect(options.controls).toContain("flight");
    expect(code).toContain("trackdraw-viewer.css");
    expect(code).toContain("./track.snapshot.json");
    expect(code).not.toMatch(/flight|showCameraControls/);
  });
  it("round-trips the chosen layout and settings without reviving disabled playback", () => {
    const options = {
      ...startingOptions,
      flight: undefined,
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
    expect(restored.options).toEqual(displayOptions(options));
    expect(restored.options.flight).toBeUndefined();
  });
  it("keeps explicit overrides and enabled flight while omitting framed defaults", () => {
    const compact = displayOptions({
      ...startingOptions,
      initialView: "2d",
      scene3D: "auto",
      showViewControls: false,
      flight: { speed: 7, loop: false },
    });
    expect(compact).toEqual({
      show3DAxes: false,
      controls: ["view", "camera", "flight"],
      showViewControls: false,
      flight: {},
    });
    expect(
      readPlayground(
        "?track=technical&options=" +
          encodeURIComponent(JSON.stringify(startingOptions))
      ).options
    ).toEqual(startingOptions);
  });
  it("rejects malformed, oversized and non-display options", () => {
    for (const value of [
      "{",
      "x".repeat(3001),
      '{"source":"https://example.com"}',
      '{"apiKey":"test"}',
      '{"flight":{"speed":90}}',
    ]) {
      const state = readPlayground("?options=" + encodeURIComponent(value));
      expect(state.invalid).toBe(true);
      expect(state.options).toEqual(startingOptions);
    }
  });
  it("generates valid framework, script and options examples for the same display", async () => {
    const options = {
      ...startingOptions,
      flight: { raceLineId: "</script>" },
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

describe("Playground presets", () => {
  it("round-trips each preset and its generated options without depending on the name", () => {
    expect(presets.map((p) => p.name)).toEqual([
      "Interactive",
      "Clean",
      "Event screen",
      "Overview",
      "Analysis",
      "Transparent",
    ]);
    for (const preset of presets) {
      const path = playgroundPath("technical", preset.options);
      const url = new URL(path + "&preset=old-name", "https://portal.test");
      const { options, layout, invalid } = readPlayground(url.search);
      expect(invalid).toBe(false);
      expect(layout.id).toBe("technical");
      expect(options).toEqual(
        JSON.parse(snippets(displayOptions(preset.options)).JSON)
      );
      expect(changedSettings(options, preset.options)).toBe(0);
      expect(selectedPreset(url.search, options)).toBe(preset);
    }
  });
  it("counts independent playback edits and ignores defaults", () => {
    const edit = {
      ...startingOptions,
      flight: { autoplay: true, loop: true, speed: 10 },
    };
    expect(changedSettings(edit, startingOptions)).toBe(2);
    expect(
      changedSettings({ ...edit, flight: undefined }, startingOptions)
    ).toBe(1);
    expect(
      changedSettings(
        { ...startingOptions, flight: { loop: true } },
        startingOptions
      )
    ).toBe(0);
    const old = new URL(
      playgroundPath("circuit", edit) + "&preset=event",
      "https://portal.test"
    );
    const restored = readPlayground(old.search);
    expect(restored.options).toEqual(displayOptions(edit));
    expect(selectedPreset(old.search, restored.options).name).toBe(
      "Event screen"
    );
  });
  it("retains transparent overrides and rejects flight on a transparent stage", () => {
    const options = {
      presentation: "transparent",
      initialView: "2d",
      showViewControls: true,
      showRaceLineCurtain: true,
      show3DAxes: true,
    } as const;
    expect(displayOptions(options)).toEqual(options);
    expect(
      readPlayground(
        "?options=" +
          encodeURIComponent(JSON.stringify({ ...options, flight: {} }))
      ).invalid
    ).toBe(true);
  });
});

describe("playground code", () => {
  const code = snippets({
    ...startingOptions,
    flight: { autoplay: true, loop: true },
    camera3D: { position: [23, 31, 46], target: [23, 0, 18] },
  });
  it("keeps the options intact while making them easier to read", () => {
    const text = formatOptions(code.JavaScript);
    const read = (source: string) =>
      new Function(
        "return " + source.slice(source.indexOf(", {") + 2).split(");")[0]
      )();
    expect(read(text)).toEqual(read(code.JavaScript));
    expect(text).toContain("  flight: { autoplay: true, loop: true },");
    expect(text).toContain("    position: [23, 31, 46],");
  });
  it("finds every line of a setting", () => {
    const text = formatOptions(code.JavaScript);
    const [from, to] = settingLines(text, "camera3D");
    expect(text.split("\n").slice(from, to + 1)).toEqual([
      "  camera3D: {",
      "    position: [23, 31, 46],",
      "    target: [23, 0, 18]",
      "  }",
    ]);
    expect(settingLines(text, "autoRotate")).toEqual([-1, -1]);
    expect(settingLines(text)).toEqual([-1, -1]);
  });
});
