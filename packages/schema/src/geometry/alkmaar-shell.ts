import { alkmaarDimensions, pillarOffset } from "./alkmaar.js";

// Approximate plan in metres, with the ridge along X. Each turn ends at a
// point between two diagonal walls. The two longer walls carry the stands.
export const perimeter: [number, number][] = [
  [-27, -39],
  [27, -39],
  [42, -32],
  [60, 0],
  [42, 32],
  [27, 39],
  [-27, 39],
  [-42, 32],
  [-60, 0],
  [-42, -32],
];
export const wallSegments = perimeter.map(([x, z], i) => {
  const [endX, endZ] = perimeter[(i + 1) % perimeter.length];
  const dx = endX - x,
    dz = endZ - z;
  const length = Math.hypot(dx, dz);
  const nx = -dz / length,
    nz = dx / length;
  return {
    length,
    stands: dz === 0,
    centerX: x + dx / 2,
    centerZ: z + dz / 2,
    yaw: Math.atan2(nx, nz),
    clearance: (px: number, pz: number) => (px - x) * nx + (pz - z) * nz,
  };
});

// Published clear height at the ridge. Eave and fold heights are estimates.
export const ridgeHeight = alkmaarDimensions.ceilingHeight;
export const roofHeight = (z: number) => ridgeHeight - Math.abs(z) * 0.11;
export const eave = 7.25;

type Point = [number, number, number];

/** Project a roof triangle onto the XZ plane for camera cutaways. */
export function roofFacet(a: Point, b: Point, c: Point) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    ex = c[0] - a[0],
    ez = c[2] - a[2];
  const det = dx * ez - ex * dz;
  function heightAt(x: number, z: number) {
    const u = ((x - a[0]) * ez - (z - a[2]) * ex) / det;
    const v = ((z - a[2]) * dx - (x - a[0]) * dz) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001)
      return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
  }
  const vertices: [Point, Point, Point] = det < 0 ? [a, b, c] : [a, c, b];
  return { heightAt, vertices };
}

export const mixRoofPoint = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function roofSection(side: -1 | 1) {
  const ridge = pillarOffset;
  const innerTip = 4;
  const tipHeight = roofHeight(32);

  const at = (x: number, z: number): Point => [x, roofHeight(z), side * z];
  const lip = (x: number): Point => [x, eave, side * 39];
  const left = at(-ridge, 0),
    right = at(ridge, 0);
  const innerLeft = at(-innerTip, 32),
    innerRight = at(innerTip, 32);
  const l = mixRoofPoint(left, innerLeft, 13 / 32),
    r = mixRoofPoint(right, innerRight, 13 / 32);

  function wing(end: -1 | 1) {
    const peak: Point = [end * ridge, ridgeHeight, 0];
    const inner = at(end * innerTip, 32);
    const outer: Point = [end * 41, tipHeight, side * 30];
    const nose: Point = [end * 58, tipHeight, 0];
    const corner: Point = [end * 42, eave, side * 32];
    const tip: Point = [end * 60, eave, 0];
    const shoulder: Point = [end * 24, 8.18, side * 18];
    const valley: Point = [end * 41, 8.14, side * 10];

    return { peak, inner, outer, nose, corner, tip, shoulder, valley };
  }
  return {
    at,
    lip,
    left,
    right,
    innerLeft,
    innerRight,
    l,
    r,
    ridge,
    innerTip,
    wing,
  };
}
