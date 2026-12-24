import { expect, it } from "vitest";
import {
  getRaceLineMetrics,
  polylineLength3D,
} from "@trackdraw/schema/geometry/race-line-metrics";

it("keeps height changes at the same horizontal distance", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 4, z: 12 },
    { x: 3, y: 4, z: 7 },
    { x: 3, y: 4, z: 7 },
  ] as const;
  expect(getRaceLineMetrics(points)).toEqual({
    totalLength2D: 5,
    elevationSamples: [
      { d: 0, z: 0 },
      { d: 5, z: 12 },
      { d: 5, z: 7 },
      { d: 5, z: 7 },
    ],
  });
  expect(polylineLength3D(points)).toBe(18);
});

it("counts a closing edge only when supplied", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 4 },
  ];
  expect(getRaceLineMetrics(points).totalLength2D).toBe(7);
  expect(getRaceLineMetrics([...points, points[0]]).totalLength2D).toBe(12);
});

it("keeps empty and single-point lines at zero length", () => {
  expect(getRaceLineMetrics([])).toEqual({
    totalLength2D: 0,
    elevationSamples: [],
  });
  const point = [{ x: 4, y: 3, z: 2 }];
  expect(getRaceLineMetrics(point)).toEqual({
    totalLength2D: 0,
    elevationSamples: [{ d: 0, z: 2 }],
  });
  expect(polylineLength3D([])).toBe(0);
  expect(polylineLength3D(point)).toBe(0);
});
