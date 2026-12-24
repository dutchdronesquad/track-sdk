import { distance2D } from "./race-line-metrics.js";
import type { PolylinePoint } from "../shape-types.js";
import {
  getPolyline2DPoints,
  type SmoothPolylineOptions,
} from "./race-line-smoothing.js";

const MAX_ARROWS = 1000;

/** Distances in metres along a curve. Closed laps start half a spacing from the seam. */
export function* arrowDistances(
  length: number,
  spacing: number,
  closed: boolean
) {
  if (
    !Number.isFinite(length) ||
    length <= 0 ||
    !Number.isFinite(spacing) ||
    spacing <= 0
  )
    return;
  const step = Math.max(spacing, length / MAX_ARROWS);
  let target = closed ? step / 2 : step;
  for (
    let count = 0;
    target < length && count < MAX_ARROWS;
    count++, target += step
  ) {
    yield target;
  }
}

/** Place arrows on a Race Line using its 2D sampling options. */
export function getPolylineArrowMarkers(
  points: readonly PolylinePoint[],
  spacing: number,
  options?: SmoothPolylineOptions & { smooth?: boolean }
): Array<{ x: number; y: number; angle: number }> {
  return arrowMarkersAlongCurve(
    getPolyline2DPoints(points, options),
    spacing,
    options?.closed ?? false
  );
}

/** Use existing 2D samples, including the closing edge for a lap. Angles are in radians. */
export function arrowMarkersAlongCurve(
  smoothPoints: readonly PolylinePoint[],
  spacing: number,
  closed: boolean
) {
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

  const markers: Array<{ x: number; y: number; angle: number }> = [];

  let segmentIndex = 1;
  for (const target of arrowDistances(totalLength, spacing, closed)) {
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
