import type { PolylinePoint } from "../shape-types.js";
import { distance2D, distance3D } from "./race-line-metrics.js";

export interface SmoothPolylineOptions {
  alpha?: number;
  closed?: boolean;
  dimensions?: "2d" | "3d";
  samplesPerSegment?: number;
}

function normalizeSmoothOptions(
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
): Required<SmoothPolylineOptions> {
  const options =
    typeof samplesPerSegmentOrOptions === "number"
      ? { samplesPerSegment: samplesPerSegmentOrOptions }
      : samplesPerSegmentOrOptions;
  const samplesPerSegment = options?.samplesPerSegment ?? 8;
  if (!Number.isSafeInteger(samplesPerSegment) || samplesPerSegment < 1)
    throw new RangeError("samplesPerSegment must be a positive integer.");
  return {
    alpha: options?.alpha ?? 0.5,
    closed: options?.closed ?? false,
    dimensions: options?.dimensions ?? "2d",
    samplesPerSegment,
  };
}

function getWrappedPoint<T>(points: readonly T[], index: number): T {
  return points[((index % points.length) + points.length) % points.length];
}

function extrapolatePoint(
  anchor: PolylinePoint,
  neighbor: PolylinePoint
): PolylinePoint {
  return {
    x: anchor.x * 2 - neighbor.x,
    y: anchor.y * 2 - neighbor.y,
    z: (anchor.z ?? 0) * 2 - (neighbor.z ?? 0),
  };
}

function getControlPoint(
  points: readonly PolylinePoint[],
  index: number,
  closed: boolean
): PolylinePoint {
  if (closed) return getWrappedPoint(points, index);

  if (index < 0) {
    return extrapolatePoint(points[0], points[1] ?? points[0]);
  }

  if (index >= points.length) {
    return extrapolatePoint(
      points[points.length - 1],
      points[points.length - 2] ?? points[points.length - 1]
    );
  }

  return points[index];
}

function chordLength(
  a: PolylinePoint,
  b: PolylinePoint,
  alpha: number,
  dimensions: "2d" | "3d"
): number {
  const distance = dimensions === "3d" ? distance3D(a, b) : distance2D(a, b);
  return Math.max(distance ** alpha, 1e-4);
}

function interpolateChannel(
  t: number,
  t0: number,
  t1: number,
  t2: number,
  t3: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const safeLerp = (
    startT: number,
    endT: number,
    startValue: number,
    endValue: number
  ) => {
    const span = endT - startT;
    if (Math.abs(span) < 1e-6) return startValue;
    return ((endT - t) / span) * startValue + ((t - startT) / span) * endValue;
  };

  const a1 = safeLerp(t0, t1, p0, p1);
  const a2 = safeLerp(t1, t2, p1, p2);
  const a3 = safeLerp(t2, t3, p2, p3);
  const b1 = safeLerp(t0, t2, a1, a2);
  const b2 = safeLerp(t1, t3, a2, a3);
  return safeLerp(t1, t2, b1, b2);
}

function sampleCatmullRomPoint(
  t: number,
  p0: PolylinePoint,
  p1: PolylinePoint,
  p2: PolylinePoint,
  p3: PolylinePoint,
  alpha: number,
  dimensions: "2d" | "3d"
) {
  const t0 = 0;
  const t1 = t0 + chordLength(p0, p1, alpha, dimensions);
  const t2 = t1 + chordLength(p1, p2, alpha, dimensions);
  const t3 = t2 + chordLength(p2, p3, alpha, dimensions);
  const sampleT = t1 + (t2 - t1) * t;

  return {
    x: interpolateChannel(sampleT, t0, t1, t2, t3, p0.x, p1.x, p2.x, p3.x),
    y: interpolateChannel(sampleT, t0, t1, t2, t3, p0.y, p1.y, p2.y, p3.y),
    z: interpolateChannel(
      sampleT,
      t0,
      t1,
      t2,
      t3,
      p0.z ?? 0,
      p1.z ?? 0,
      p2.z ?? 0,
      p3.z ?? 0
    ),
  };
}

function getClosedPolylinePoints(
  points: readonly PolylinePoint[]
): PolylinePoint[] {
  if (!points.length) return [];
  return [...points, { ...points[0] }];
}

function getSegmentCount(
  points: readonly PolylinePoint[],
  closed: boolean
): number {
  if (points.length < 2) return 0;
  return closed ? points.length : points.length - 1;
}

function smoothPolylinePoints(
  points: readonly PolylinePoint[],
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
) {
  const { alpha, closed, dimensions, samplesPerSegment } =
    normalizeSmoothOptions(samplesPerSegmentOrOptions);

  if (points.length < 2) return points.map((point) => ({ ...point }));
  if (points.length < 3) {
    return (closed ? getClosedPolylinePoints(points) : points).map((point) => ({
      ...point,
    }));
  }

  const segmentCount = getSegmentCount(points, closed);
  const result: PolylinePoint[] = [];

  for (let segmentIndex = 0; segmentIndex < segmentCount; segmentIndex += 1) {
    const p0 = getControlPoint(points, segmentIndex - 1, closed);
    const p1 = getControlPoint(points, segmentIndex, closed);
    const p2 = getControlPoint(points, segmentIndex + 1, closed);
    const p3 = getControlPoint(points, segmentIndex + 2, closed);

    // Preserve the viewer’s continuous sampling pattern at joins.
    for (
      let sampleIndex = segmentIndex === 0 ? 0 : 1;
      sampleIndex < samplesPerSegment;
      sampleIndex += 1
    ) {
      result.push(
        sampleCatmullRomPoint(
          sampleIndex / samplesPerSegment,
          p0,
          p1,
          p2,
          p3,
          alpha,
          dimensions
        )
      );
    }
  }

  result.push(...(closed ? [{ ...points[0] }] : [{ ...points.at(-1)! }]));
  return result;
}

function smoothPolylinePointSegments(
  points: readonly PolylinePoint[],
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
) {
  const { alpha, closed, dimensions, samplesPerSegment } =
    normalizeSmoothOptions(samplesPerSegmentOrOptions);

  if (points.length < 2) return [];
  if (points.length < 3) {
    const basePoints = closed ? getClosedPolylinePoints(points) : points;
    const segments: PolylinePoint[][] = [];
    for (let index = 1; index < basePoints.length; index += 1) {
      segments.push([{ ...basePoints[index - 1] }, { ...basePoints[index] }]);
    }
    return segments;
  }

  const segmentCount = getSegmentCount(points, closed);
  const segments: PolylinePoint[][] = [];

  for (let segmentIndex = 0; segmentIndex < segmentCount; segmentIndex += 1) {
    const p0 = getControlPoint(points, segmentIndex - 1, closed);
    const p1 = getControlPoint(points, segmentIndex, closed);
    const p2 = getControlPoint(points, segmentIndex + 1, closed);
    const p3 = getControlPoint(points, segmentIndex + 2, closed);
    const segmentPoints: PolylinePoint[] = [];

    for (
      let sampleIndex = 0;
      sampleIndex < samplesPerSegment;
      sampleIndex += 1
    ) {
      segmentPoints.push(
        sampleCatmullRomPoint(
          sampleIndex / samplesPerSegment,
          p0,
          p1,
          p2,
          p3,
          alpha,
          dimensions
        )
      );
    }

    segmentPoints.push({ ...p2 });
    segments.push(segmentPoints);
  }

  return segments;
}

export function smoothPolyline(
  points: readonly PolylinePoint[],
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
): Array<{ x: number; y: number }> {
  return smoothPolylinePoints(points, samplesPerSegmentOrOptions).map(
    ({ x, y }) => ({ x, y })
  );
}

export function getPolyline2DPoints(
  points: readonly PolylinePoint[],
  options?: SmoothPolylineOptions & { smooth?: boolean }
): Array<{ x: number; y: number }> {
  const smooth = options?.smooth ?? true;
  const closed = options?.closed ?? false;

  if (!smooth) {
    const projected = points.map(({ x, y }) => ({ x, y }));
    if (closed && projected.length) projected.push({ ...projected[0] });
    return projected;
  }

  return smoothPolyline(points, options);
}

export function getPolylineSegment2DPoints(
  points: readonly PolylinePoint[],
  options?: SmoothPolylineOptions & { smooth?: boolean }
): PolylinePoint[][] {
  const smooth = options?.smooth ?? true;
  const closed = options?.closed ?? false;

  if (!smooth) {
    const basePoints = closed ? getClosedPolylinePoints(points) : points;
    const segments: PolylinePoint[][] = [];
    for (let index = 1; index < basePoints.length; index += 1) {
      segments.push([{ ...basePoints[index - 1] }, { ...basePoints[index] }]);
    }
    return segments;
  }

  return smoothPolylinePointSegments(points, options);
}

export function smoothPolyline3D(
  points: readonly PolylinePoint[],
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
): Array<{ x: number; y: number; z: number }> {
  const options =
    typeof samplesPerSegmentOrOptions === "number"
      ? {
          dimensions: "3d" as const,
          samplesPerSegment: samplesPerSegmentOrOptions,
        }
      : { ...samplesPerSegmentOrOptions, dimensions: "3d" as const };

  return smoothPolylinePoints(points, options).map(({ x, y, z }) => ({
    x,
    y,
    z: z ?? 0,
  }));
}

export function getPolylineSegment3DPoints(
  points: readonly PolylinePoint[],
  samplesPerSegmentOrOptions?: number | SmoothPolylineOptions
): Array<Array<{ x: number; y: number; z: number }>> {
  const options =
    typeof samplesPerSegmentOrOptions === "number"
      ? {
          dimensions: "3d" as const,
          samplesPerSegment: samplesPerSegmentOrOptions,
        }
      : { ...samplesPerSegmentOrOptions, dimensions: "3d" as const };

  return smoothPolylinePointSegments(points, options).map((segment) =>
    segment.map(({ x, y, z }) => ({
      x,
      y,
      z: z ?? 0,
    }))
  );
}
