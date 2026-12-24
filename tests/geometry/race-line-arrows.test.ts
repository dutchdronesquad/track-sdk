import { expect, it } from "vitest";
import {
  arrowDistances,
  arrowMarkersAlongCurve,
  getPolylineArrowMarkers,
} from "@trackdraw/schema/geometry/race-line-arrows";
import { getPolyline2DDerived } from "../../packages/viewer/src/lib/track/polyline-derived";

const corner = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
];

it("places arrows on the incoming edge at a corner and excludes the finish", () => {
  const markers = getPolylineArrowMarkers(corner, 2, { smooth: false });
  expect(markers).toEqual([
    { x: 2, y: 0, angle: 0 },
    { x: 4, y: 0, angle: 0 },
    { x: 4, y: 2, angle: Math.PI / 2 },
  ]);
  expect(
    arrowMarkersAlongCurve([corner[0], corner[1], ...corner.slice(1)], 2, false)
  ).toEqual(markers);
});

it("starts half a spacing into a lap and points along the closing edge", () => {
  const points = [...corner, { x: 0, y: 4 }];
  expect(
    getPolylineArrowMarkers(points, 4, { closed: true, smooth: false })
  ).toEqual([
    { x: 2, y: 0, angle: 0 },
    { x: 4, y: 2, angle: Math.PI / 2 },
    { x: 2, y: 4, angle: Math.PI },
    { x: 0, y: 2, angle: -Math.PI / 2 },
  ]);
});

it("preserves the separate short-lap rules for plan and 3D", () => {
  expect(
    getPolylineArrowMarkers(corner.slice(0, 2), 10, { closed: true })
  ).toEqual([]);
  expect([...arrowDistances(8, 10, true)]).toEqual([5]);
  expect([...arrowDistances(8, 10, false)]).toEqual([]);
});

it("bounds distances even for tiny spacing and ignores invalid intervals", () => {
  const distances = [...arrowDistances(1000, 1e-10, true)];
  expect(distances).toHaveLength(1000);
  expect(distances.at(-1)).toBe(999.5);
  for (const spacing of [0, -1, Infinity, NaN])
    expect([...arrowDistances(10, spacing, true)]).toEqual([]);
});

it("uses the supplied samples for pre-sampled bends and respects visibility", () => {
  const line = {
    id: "turn",
    kind: "polyline" as const,
    x: 0,
    y: 0,
    rotation: 0,
    points: corner,
    smooth: false,
    arrowSpacing: 2,
  };
  expect(getPolyline2DDerived(line).arrowMarkers).toEqual([]);
  expect(
    getPolyline2DDerived({ ...line, showArrows: true }).arrowMarkers
  ).toEqual(arrowMarkersAlongCurve(corner, 2, false));
});
