import {
  distance2D,
  polylineLength3D,
} from "@trackdraw/schema/geometry/race-line-metrics";
import type { PolylinePoint } from "../types";
import {
  getPolyline2DPoints,
  type SmoothPolylineOptions,
} from "@trackdraw/schema/geometry/race-line-smoothing";

export function getAdaptiveCurveSegments(
  points: PolylinePoint[],
  density = 6
): number {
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

export function getPolylineArrowMarkers(
  points: PolylinePoint[],
  spacing: number,
  options?: SmoothPolylineOptions & { smooth?: boolean }
): Array<{ x: number; y: number; angle: number }> {
  const closed = options?.closed ?? false;
  const smoothPoints = getPolyline2DPoints(points, {
    ...options,
    closed,
    smooth: options?.smooth ?? true,
  });

  if (smoothPoints.length < 2 || spacing <= 0) return [];

  const distances = [0];
  for (let index = 1; index < smoothPoints.length; index += 1) {
    distances.push(
      distances[index - 1] +
        distance2D(smoothPoints[index - 1], smoothPoints[index])
    );
  }

  const totalLength = distances.at(-1) ?? 0;
  if (totalLength < spacing) return [];

  // Tiny user-supplied spacing must never allocate an unbounded marker list.
  const effectiveSpacing = Math.max(spacing, totalLength / 1000);
  const startOffset = closed ? effectiveSpacing / 2 : effectiveSpacing;
  const markers: Array<{ x: number; y: number; angle: number }> = [];

  let segmentIndex = 1;
  for (
    let target = startOffset;
    target < totalLength && markers.length < 1000;
    target += effectiveSpacing
  ) {
    while (
      segmentIndex < distances.length &&
      distances[segmentIndex] < target
    ) {
      segmentIndex += 1;
    }

    if (segmentIndex >= smoothPoints.length) break;

    const prev = smoothPoints[segmentIndex - 1];
    const next = smoothPoints[segmentIndex];
    const segmentStart = distances[segmentIndex - 1];
    const segmentEnd = distances[segmentIndex];
    const span = Math.max(segmentEnd - segmentStart, 1e-6);
    const t = (target - segmentStart) / span;
    const x = prev.x + (next.x - prev.x) * t;
    const y = prev.y + (next.y - prev.y) * t;
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x);

    markers.push({ x, y, angle });
  }

  return markers;
}
