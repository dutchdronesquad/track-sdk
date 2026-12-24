import type { PolylinePoint } from "../shape-types.js";

export function distance2D(a: PolylinePoint, b: PolylinePoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function distance3D(a: PolylinePoint, b: PolylinePoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));
}

/** Sum consecutive 3D segments in metres, without smoothing or closing the line. */
export function polylineLength3D(points: readonly PolylinePoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distance3D(points[i - 1], points[i]);
  }
  return total;
}

/**
 * Sample elevation at each supplied point, using cumulative horizontal distance
 * in metres. Vertical segments retain both heights at the same distance.
 * A closing segment counts only when the first point is repeated explicitly.
 */
export function getRaceLineMetrics(points: readonly PolylinePoint[]) {
  let totalLength2D = 0;
  const elevationSamples = points.map((point, index) => {
    if (index > 0) totalLength2D += distance2D(points[index - 1], point);
    return { d: totalLength2D, z: point.z ?? 0 };
  });
  return { totalLength2D, elevationSamples };
}
