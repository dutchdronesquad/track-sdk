import path from "node:path";
import { expect, it } from "vitest";
import {
  perimeter,
  wallSegments,
  roofHeight,
  roofFacet,
  eave,
} from "@trackdraw/schema/geometry/alkmaar-shell";
import { roofPanels } from "../../packages/viewer/src/lib/track/alkmaar-shell";
import { structure } from "../../packages/viewer/src/lib/track/hall-structure";

it("measures inward clearance from each wall", () => {
  expect(wallSegments).toHaveLength(10);
  expect(wallSegments.filter((w) => w.stands)).toHaveLength(2);
  for (const [i, wall] of wallSegments.entries()) {
    expect(wall.clearance(...perimeter[i])).toBeCloseTo(0);
    expect(wall.clearance(wall.centerX, wall.centerZ)).toBeCloseTo(0);
    expect(wall.clearance(0, 0)).toBeGreaterThan(0);
    expect(wall.clearance(wall.centerX * 2, wall.centerZ * 2)).toBeLessThan(0);
  }
});
it("interpolates roof height inside a facet in either winding", () => {
  expect(roofHeight(0)).toBe(11);
  expect(roofHeight(-32)).toBeCloseTo(7.48);
  const facet = roofFacet([0, 11, 0], [4, 9, 0], [0, 9, 4]);
  expect(facet.heightAt(1, 1)).toBe(10);
  expect(facet.heightAt(3, 3)).toBeUndefined();
  expect(roofFacet(...facet.vertices).heightAt(1, 1)).toBe(10);
});
it("uses the folded roof for camera cutaways", () => {
  const roof = roofPanels(structure("test"), false);
  expect(roof.heightAt(0, 0)).toBe(11);
  expect(roof.heightAt(-41, 10)).toBeCloseTo(8.14);
  expect(roof.heightAt(60, 0)).toBeCloseTo(eave);
  expect(roof.heightAt(80, 0)).toBe(eave);
  roof.mesh.geometry.dispose();
  roof.mesh.material.dispose();
});
const studio = process.env.TRACKDRAW_STUDIO;
if (studio) {
  it("matches Studio wall layout, roof vertices and cutaway heights", async () => {
    const shell = await import(
      /* @vite-ignore */ path.resolve(studio, "src/lib/track/alkmaar-shell.ts")
    );
    expect(perimeter).toEqual(shell.perimeter);
    for (const [i, { clearance, ...wall }] of wallSegments.entries()) {
      const { clearance: other, ...expected } = shell.wallSegments[i];
      expect(wall).toEqual(expected);
      for (const [x, z] of perimeter) expect(clearance(x, z)).toBe(other(x, z));
    }
    const actual = roofPanels(structure("test"), true);
    const expected = shell.roofPanels(structure("reference"), true);
    expect(actual.mesh.geometry.getAttribute("position").array).toEqual(
      expected.mesh.geometry.getAttribute("position").array
    );
    for (let x = -60; x <= 60; x += 3)
      for (let z = -39; z <= 39; z += 3)
        expect(actual.heightAt(x, z)).toBe(expected.heightAt(x, z));
    for (const { mesh } of [actual, expected]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });
}
