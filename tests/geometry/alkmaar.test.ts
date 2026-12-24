import { expect, it } from "vitest";
import {
  alkmaarDimensions,
  alkmaarNets,
  alkmaarViewSize,
  bankPoint,
  innerEdge,
  lapLength,
  outerEdge,
  trackWidth,
} from "@trackdraw/schema/geometry/alkmaar";

it("keeps the court, preview bounds and safety nets in metres", () => {
  expect(alkmaarDimensions).toEqual({
    width: 46,
    height: 42,
    ceilingHeight: 11,
  });
  expect(alkmaarViewSize).toEqual({ width: 112, height: 66 });
  expect(alkmaarNets.height).toBe(7.44);
  expect(alkmaarNets.panels).toHaveLength(10);
  const perimeter = alkmaarNets.panels.slice(0, 8);
  perimeter.forEach(([, end], i) =>
    expect(end).toEqual(perimeter[(i + 1) % 8][0])
  );
});

it("wraps at 250 metres and mirrors the opposite bend", () => {
  expect(lapLength).toBe(250);
  expect(bankPoint(250, 0.2)).toEqual(bankPoint(0, 0.2));
  expect(bankPoint(-62.5, 0.2)).toEqual(bankPoint(187.5, 0.2));
  const a = bankPoint(62.5, 0.2),
    b = bankPoint(187.5, 0.2);
  expect(a.x).toBeCloseTo((125 - Math.PI * 25) / 2 + 25, 10);
  expect(a.y).toBeCloseTo(0, 10);
  expect(b.x).toBeCloseTo(-a.x, 10);
  expect(b.y).toBeCloseTo(-a.y, 10);
  expect(b.z).toBeCloseTo(a.z, 10);
});

it.each([
  [0, 16],
  [62.5, 42],
  [125, 16],
  [187.5, 42],
])("keeps the track eight metres wide at %d m", (distance, degrees) => {
  const a = bankPoint(distance, innerEdge),
    b = bankPoint(distance, outerEdge);
  expect(trackWidth).toBe(8);
  expect(a.z).toBe(0);
  expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeCloseTo(8, 10);
  expect(b.z).toBeCloseTo(8 * Math.sin((degrees * Math.PI) / 180), 10);
});
