import { getAlkmaarPlacement } from "@trackdraw/schema/geometry/venue-placement";
import { geometryFixtures } from "@trackdraw/schema/testing/geometry";
import { it, expect } from "vitest";
import { getScenePlacement } from "../../packages/viewer/src/viewer-3d/scene-placement";
import { snapshotFixture } from "../helpers/snapshot";

it("centers rotated footprints in Alkmaar without changing the source", () => {
  const { design } = snapshotFixture();
  const bench = {
    kind: "gymbench" as const,
    id: "a",
    x: 80,
    y: 50,
    length: 4,
    depth: 1,
    height: 0.5,
    rotation: 90,
  };
  design.shapes = [bench, { ...bench, id: "b", x: 90, rotation: 0 }];
  const original = structuredClone(design);
  const { offset, field } = getScenePlacement(design, "alkmaar");
  expect(field).toMatchObject({ width: 46, height: 42, ceilingHeight: 11 });
  expect(offset).toEqual([23 - (79.5 + 92) / 2, 0, -29]);
  expect(getScenePlacement(design, "grid")).toEqual({
    field: original.field,
    offset: [0, 0, 0],
  });
  expect(design).toEqual(original);
});
it("includes the approach when centering oversized race lines", () => {
  const { design } = snapshotFixture();
  const point = (x: number) => ({ x, y: 50, z: 1 });
  design.shapes = [
    {
      id: "path",
      kind: "polyline",
      rotation: 0,
      x: 0,
      y: 0,
      smooth: false,
      points: [point(80), point(90)],
      leadIn: [point(10), point(80)],
    },
  ];
  const { offset } = getScenePlacement(design, "alkmaar");
  expect(offset[0]).toBeCloseTo(-27, 1);
  expect(offset[2]).toBeCloseTo(-29);
});
it("preserves native venue coordinates and handles an empty course", () => {
  const { design } = snapshotFixture();
  design.field.venue = "alkmaar";
  expect(getScenePlacement(design, "alkmaar")).toEqual({
    field: design.field,
    offset: [0, 0, 0],
  });
  delete design.field.venue;
  design.shapes = [];
  expect(getScenePlacement(design, "alkmaar").offset).toEqual([0, 0, 0]);
});

it.each(geometryFixtures)(
  "places $line.id without a renderer",
  ({ line, placement }) => {
    const { field } = snapshotFixture().design;
    const result = getAlkmaarPlacement({ field, shapes: [line] }, () => null);
    expect(result.field).toMatchObject(placement.field);
    expect(result.tooLarge).toBe(placement.tooLarge);
    result.offset.forEach((v, i) =>
      expect(v).toBeCloseTo(placement.offset[i], 7)
    );
  }
);

it("fits an exact-width rotated footprint and reports overflow without scaling", () => {
  const { design } = snapshotFixture();
  const gate = design.shapes[0];
  gate.rotation = 90;
  const place = (depth: number) =>
    getAlkmaarPlacement(design, (_, ppm) => ({
      x: -ppm,
      y: (-depth * ppm) / 2,
      width: 2 * ppm,
      height: depth * ppm,
    }));
  expect(place(46)).toMatchObject({ tooLarge: false, offset: [13, 0, 11] });
  expect(place(47)).toMatchObject({ tooLarge: true, offset: [13, 0, 11] });
});
