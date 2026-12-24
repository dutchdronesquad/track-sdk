import { expect, it } from "vitest";
import { getAdaptiveCurveSegments } from "@trackdraw/schema/geometry/race-line-segments";
import { getPolylineCurve3Derived } from "../../packages/viewer/src/lib/track/polyline-derived-3d";

const origin = { x: 0, y: 0 };
const climb = [origin, { x: 3, y: 4, z: 12 }];

it("bounds the count and skips paths without a segment", () => {
  expect(getAdaptiveCurveSegments([])).toBe(0);
  expect(getAdaptiveCurveSegments([origin])).toBe(0);
  expect(getAdaptiveCurveSegments([origin, origin, { x: 1, y: 0 }])).toBe(32);
  expect(getAdaptiveCurveSegments([origin, { x: 100, y: 0 }])).toBe(360);
});

it("uses the full 3D distance and preserves the viewer density", () => {
  expect(getAdaptiveCurveSegments(climb)).toBe(78);
  const line = {
    id: "climb",
    kind: "polyline" as const,
    x: 0,
    y: 0,
    rotation: 0,
    points: climb,
    smooth: false,
  };
  expect(getPolylineCurve3Derived(line)?.segmentCount).toBe(156);
  expect(getPolylineCurve3Derived(line, { density: 4 })?.segmentCount).toBe(52);
});

it("retains detail for closely spaced points", () => {
  const points = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));
  expect(getAdaptiveCurveSegments(points)).toBe(64);
});

it("adds detail at repeated vertical reversals", () => {
  const points = [0, 5, 0, 5, 0].map((z) => ({ ...origin, z }));
  expect(getAdaptiveCurveSegments(points)).toBe(162);
});

it.each([-1, Infinity, NaN])("rejects invalid density %s", (density) => {
  expect(() => getAdaptiveCurveSegments(climb, density)).toThrow(RangeError);
});
