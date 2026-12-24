import * as alkmaar from "@trackdraw/schema/geometry/alkmaar";
import { getAdaptiveCurveSegments } from "@trackdraw/schema/geometry/race-line-segments";
import { getPolylineCurve3Derived } from "../../packages/viewer/src/lib/track/polyline-derived-3d";
import { getRaceLineMetrics } from "@trackdraw/schema/geometry/race-line-metrics";
import {
  getPolyline2DPoints,
  smoothPolyline3D,
} from "@trackdraw/schema/geometry/race-line-smoothing";
import path from "node:path";
import { expect, it } from "vitest";
import {
  geometryFixtures,
  poseSettings,
  type GeometryFixture,
} from "@trackdraw/schema/testing/geometry";
import { getPolyline2DDerived } from "../../packages/viewer/src/lib/track/polyline-derived";
import { createFpvFlightPath } from "../../packages/viewer/src/lib/track/fpv-camera";
import { getScenePlacement } from "../../packages/viewer/src/viewer-3d/scene-placement";
import { snapshotFixture } from "../helpers/snapshot";

function checkLine(
  fixture: GeometryFixture,
  derived: ReturnType<typeof getPolyline2DDerived>
) {
  expect(derived.elevationSamples).toEqual(
    getRaceLineMetrics(fixture.line.points).elevationSamples
  );
  expect(derived.smoothPoints).toHaveLength(fixture.pointCount);
  expect(derived.totalLength2D).toBeCloseTo(fixture.totalLength2D, 7);
  for (const { index, x, y } of fixture.samples) {
    expect(derived.smoothPoints[index].x).toBeCloseTo(x, 7);
    expect(derived.smoothPoints[index].y).toBeCloseTo(y, 7);
  }
}

function checkFlight(
  fixture: GeometryFixture,
  flight: ReturnType<typeof createFpvFlightPath>,
  studio = false
) {
  if (!flight) throw new Error("Missing flight path");
  // Studio uses a different arc-length table. Allow 2 mm in total length
  // and 1 mm per camera coordinate, while pinning SDK output more tightly.
  const lengthTolerance = studio ? 0.002 : 1e-7;
  expect(Math.abs(flight.length - fixture.length)).toBeLessThan(
    lengthTolerance
  );
  expect(Math.abs(flight.playbackLength - fixture.playbackLength)).toBeLessThan(
    lengthTolerance
  );
  for (const pose of fixture.poses) {
    const actual = flight.poseAt(pose.progress, 0, 1 / 60, poseSettings);
    for (const key of ["position", "lookTarget", "up"] as const) {
      actual[key].toArray().forEach((value, i) => {
        expect(
          Math.abs(value - pose[key][i]),
          key + " at " + pose.progress
        ).toBeLessThan(studio ? 0.001 : 1e-7);
      });
    }
    expect(Math.abs(actual.bankAngle - pose.bankAngle)).toBeLessThan(
      studio ? 0.0001 : 1e-7
    );
  }
}

it.each(geometryFixtures)("viewer follows $line.id", (fixture) => {
  const { line, placement } = fixture;
  checkLine(fixture, getPolyline2DDerived(line));
  checkFlight(fixture, createFpvFlightPath(line, line.closed));
  const { design } = snapshotFixture();
  design.shapes = [line];
  const actual = getScenePlacement(design, "alkmaar");
  expect(actual.field).toMatchObject(placement.field);
  expect(actual.tooLarge).toBe(placement.tooLarge);
  actual.offset.forEach((value, i) =>
    expect(value).toBeCloseTo(placement.offset[i], 7)
  );
});

const studio = process.env.TRACKDRAW_STUDIO;
if (studio) {
  const load = (name: string) =>
    import(
      /* @vite-ignore */ path.resolve(studio, "src/lib/track", name + ".ts")
    );
  const [lines, camera, locations, geometry, curves] = await Promise.all([
    load("polyline-derived"),
    load("fpvCamera"),
    load("locations"),
    load("geometry"),
    load("polyline-derived-3d"),
  ]);
  const venue = await load("alkmaar");
  it("matches Studio’s Alkmaar layout and banking over the full lap", () => {
    expect(alkmaar.alkmaarDimensions).toEqual(venue.alkmaarDimensions);
    expect(alkmaar.alkmaarViewSize).toEqual(venue.alkmaarViewSize);
    expect(alkmaar.alkmaarNets).toEqual(venue.alkmaarNets);
    expect(alkmaar.pillarOffset).toBe(venue.pillarOffset);
    expect(alkmaar.concourseHeight).toBe(venue.concourseHeight);
    for (let distance = 0; distance < 250; distance += 0.5) {
      for (const across of [-0.77, 0.2, 7.23]) {
        expect(
          alkmaar.bankPoint(distance, across),
          `distance ${distance}, across ${across}`
        ).toEqual(venue.bankPoint(distance, across));
      }
    }
  });
  it.each(geometryFixtures)("Studio follows $line.id", (fixture) => {
    const { line, placement } = fixture;
    for (const arrowSpacing of [2.5, 15]) {
      const marked = { ...line, showArrows: true, arrowSpacing };
      const arrows = getPolyline2DDerived(marked).arrowMarkers;
      expect(arrows.length).toBeGreaterThan(0);
      expect(arrows).toEqual(lines.getPolyline2DDerived(marked).arrowMarkers);
    }
    const derived = lines.getPolyline2DDerived(line);
    checkLine(fixture, derived);
    const options = { closed: line.closed, samplesPerSegment: 18 };
    expect(getPolyline2DPoints(line.points, options)).toEqual(
      derived.smoothPoints
    );
    expect(smoothPolyline3D(line.points, options)).toEqual(
      geometry.smoothPolyline3D(line.points, options)
    );
    // Also compare the control points before smoothing hits the segment cap.
    for (const density of [2, 6, 12]) {
      expect(getAdaptiveCurveSegments(line.points, density)).toBe(
        geometry.getAdaptiveCurveSegments(line.points, density)
      );
    }
    expect(getPolylineCurve3Derived(line)?.segmentCount).toBe(
      curves.getPolylineCurve3Derived(line).segmentCount
    );
    checkFlight(
      fixture,
      camera.createFpvFlightPath(line, { lapOnly: line.closed }),
      true
    );
    expect(locations.locationDimensions("alkmaar")).toEqual(placement.field);
  });
}
