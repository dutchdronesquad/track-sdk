import { distance2D } from "@trackdraw/schema/geometry/race-line-metrics";
import type { PolylinePoint } from "../types";
import {
  getPolyline2DPoints,
  type SmoothPolylineOptions,
} from "@trackdraw/schema/geometry/race-line-smoothing";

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
