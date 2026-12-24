import { expect, it } from "vitest";
import {
  getPolyline2DPoints,
  getPolylineSegment2DPoints,
  getPolylineSegment3DPoints,
  smoothPolyline3D,
} from "@trackdraw/schema/geometry/race-line-smoothing";

const points = [
  { x: 0, y: 0 },
  { x: 4, y: 3, z: 8 },
  { x: 8, y: 0, z: 1 },
] as const;

it("preserves short inputs without inventing a curve", () => {
  expect(smoothPolyline3D([])).toEqual([]);
  expect(getPolylineSegment2DPoints([points[0]])).toEqual([]);
  expect(smoothPolyline3D(points.slice(0, 2))).toEqual([
    { ...points[0], z: 0 },
    points[1],
  ]);
});

it("keeps all segment endpoints including the closing edge", () => {
  const options = { closed: true, samplesPerSegment: 4 };
  const segments = getPolylineSegment3DPoints(points, options);
  expect(segments).toHaveLength(3);
  for (const [i, segment] of segments.entries()) {
    expect(segment).toHaveLength(5);
    expect(segment[0]).toEqual({ z: 0, ...points[i] });
    expect(segment.at(-1)).toEqual(segments[(i + 1) % segments.length][0]);
  }
  const curve = smoothPolyline3D(points, options);
  expect(curve.at(-1)).toEqual(curve[0]);
  expect(getPolylineSegment2DPoints(points, options)).toHaveLength(3);
});

it("preserves pre-sampled bends and keeps the source untouched", () => {
  const options = { smooth: false, closed: true };
  expect(getPolyline2DPoints(points, options)).toEqual([
    { x: 0, y: 0 },
    { x: 4, y: 3 },
    { x: 8, y: 0 },
    { x: 0, y: 0 },
  ]);
  const segments = getPolylineSegment2DPoints(points, options);
  expect(segments[2]).toEqual([points[2], points[0]]);
  expect(segments[0][0]).not.toBe(points[0]);
});

it("keeps repeated points finite and distinguishes horizontal from vertical chords", () => {
  const repeated = [points[0], points[0], ...points];
  const flight = smoothPolyline3D(repeated);
  expect(flight.every((p) => Object.values(p).every(Number.isFinite))).toBe(
    true
  );
  expect(smoothPolyline3D(points)[3].x).not.toBeCloseTo(
    getPolyline2DPoints(points)[3].x,
    5
  );
});

it.each([0, -1, 1.5, Infinity, NaN])(
  "rejects invalid sample counts (%s)",
  (count) => {
    expect(() => smoothPolyline3D(points, count)).toThrow(RangeError);
  }
);
