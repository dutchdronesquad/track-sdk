import type { PolylinePoint } from "../shape-types.js";
import { polylineLength3D } from "./race-line-metrics.js";

/**
 * Choose a 3D curve segment count from the supplied points in metres.
 * Density sets the length-based target per metre. Point count and tight
 * turns can increase it. The viewer passes 12 for its sampled Race Lines.
 */
export function getAdaptiveCurveSegments(
  points: readonly PolylinePoint[],
  density = 6
): number {
  if (!Number.isFinite(density) || density < 0)
    throw new RangeError("Density must be a finite non-negative number.");
  if (points.length < 2) return 0;

  const getTurnWeight = (
    prev: PolylinePoint,
    current: PolylinePoint,
    next: PolylinePoint
  ) => {
    const ax = current.x - prev.x;
    const ay = current.y - prev.y;
    const az = (current.z ?? 0) - (prev.z ?? 0);
    const bx = next.x - current.x;
    const by = next.y - current.y;
    const bz = (next.z ?? 0) - (current.z ?? 0);
    const aLen = Math.hypot(ax, ay, az);
    const bLen = Math.hypot(bx, by, bz);
    if (aLen < 1e-4 || bLen < 1e-4) return 0;

    const dot = (ax * bx + ay * by + az * bz) / (aLen * bLen);
    const clampedDot = Math.max(-1, Math.min(1, dot));
    const turnAngle = Math.acos(clampedDot);
    const turnStrength = turnAngle / Math.PI;
    const localScale = Math.min((aLen + bLen) / 2, 6);
    return turnStrength * localScale;
  };

  const length = polylineLength3D(points);
  const byLength = Math.round(length * density);
  const byPoints = (points.length - 1) * 16;
  let turnBonus = 0;

  for (let index = 1; index < points.length - 1; index += 1) {
    turnBonus += getTurnWeight(
      points[index - 1],
      points[index],
      points[index + 1]
    );
  }

  const byTurns = Math.round(turnBonus * density * 1.8);
  return Math.max(32, Math.min(360, Math.max(byLength, byPoints, byTurns)));
}
