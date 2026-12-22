import { surroundingsFirst } from "../../packages/viewer/src/lib/track/items/registry";
import { siteFenceGeometry } from "../../packages/viewer/src/lib/track/site-fence-geometry";
import { plantGeometry } from "../../packages/viewer/src/lib/track/plant-geometry";
import { it, expect } from "vitest";
import { getShapeLocalBounds } from "../../packages/viewer/src/components/canvas/renderers/shape-bounds";
import { createGymGeometry } from "../../packages/viewer/src/lib/track/gym-geometry";
import { raceLineStrokes } from "../../packages/viewer/src/lib/track/race-line-color";
import { viewerShapeSchema } from "../../packages/schema/src/snapshot/schema";
import {
  getRequiredViewer,
  isViewerCompatible,
} from "../../packages/schema/src/snapshot/version";
import { RENDERER_CAPABILITIES } from "../../packages/viewer/src/snapshot/version";
const base = { x: 1, y: 2, rotation: 90, id: "item" };
it.each(["gymbench", "vaultingbox", "tree", "hedge"] as const)(
  "preserves %s dimensions, bounds and native mesh",
  (kind) => {
    const shape = { ...base, kind, length: 3, height: 0.6, depth: 0.4 };
    expect(viewerShapeSchema.parse(shape)).toEqual(shape);
    expect(viewerShapeSchema.safeParse({ ...shape, depth: -1 }).success).toBe(
      false
    );
    expect(getShapeLocalBounds(shape, 10)).toEqual({
      x: -15,
      y: -2,
      width: 30,
      height: 4,
    });
    const geometry =
      kind === "tree" || kind === "hedge"
        ? plantGeometry(kind).clone()
        : createGymGeometry({ ...shape, kind });
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(0);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(1);
    geometry.dispose();
    expect(RENDERER_CAPABILITIES).toContain("shape:" + kind);
  }
);
it("preserves sampled height and approach without re-smoothing or exporting pad IDs", () => {
  const points = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 1, z: 1 },
    { x: 2, y: 0, z: 2 },
  ];
  const path = {
    ...base,
    kind: "polyline" as const,
    points,
    smooth: false,
    leadIn: points.slice(0, 2),
  };
  expect(
    viewerShapeSchema.parse({
      ...path,
      leadIn: path.leadIn.map((p) => ({ ...p, padsId: "private" })),
    })
  ).toEqual(path);
  expect(
    viewerShapeSchema.safeParse({ ...path, leadIn: [points[0]] }).success
  ).toBe(false);
  const strokes = raceLineStrokes(path, 10);
  expect(strokes).toHaveLength(2);
  expect(strokes[0]).toMatchObject({
    from: "#2465f5",
    to: "#8b5cf6",
    x2: 10,
    y2: 10,
  });
  expect(strokes[1].to).toBe("#f97316");
  const required = getRequiredViewer([path], {
    width: 46,
    height: 42,
    gridStep: 1,
    ppm: 20,
    origin: "tl",
    ceilingHeight: 11,
    venue: "alkmaar",
  });
  expect(required.capabilities).toEqual([
    "field:ceiling",
    "shape:polyline",
    "shape:polyline:lead-in",
    "venue:alkmaar",
  ]);
  expect(
    isViewerCompatible(required, {
      rendererVersion: "1.2.0",
      capabilities: new Set(["shape:polyline"]),
    })
  ).toBe(false);
  expect(
    isViewerCompatible(required, {
      rendererVersion: "1.3.0",
      capabilities: new Set(RENDERER_CAPABILITIES),
    })
  ).toBe(true);
});

it("distinguishes existing site fences from race barriers with the same variant", () => {
  const fence = {
    ...base,
    kind: "barrier" as const,
    variant: "fence" as const,
    width: 4,
    height: 1.6,
  };
  const site = {
    ...fence,
    meta: {
      catalog: {
        version: 1,
        official: false,
        assignedKind: "barrier",
        elementId: "trackdraw-site-fence",
        snapshot: { name: "Site fence", dimensionsLabel: "4 m" },
      },
    },
  };
  expect(viewerShapeSchema.parse(site)).toEqual(site);
  expect(getShapeLocalBounds(site, 10)?.height).toBe(1.5);
  expect(getShapeLocalBounds(fence, 10)?.height).toBe(6);
  expect(surroundingsFirst([fence, site])).toEqual([site, fence]);
  const panel = siteFenceGeometry();
  panel.computeBoundingBox();
  expect(panel.boundingBox!.max.y).toBe(1);
  expect(panel.boundingBox!.max.z).toBeCloseTo(0.075);
});
