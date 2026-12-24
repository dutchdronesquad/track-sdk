import { alkmaarDimensions } from "./alkmaar.js";
import { getPolyline2DPoints } from "./race-line-smoothing.js";
import type {
  PolylineShape,
  PolylinePoint,
  TrackDesign,
} from "../shape-types.js";
import type { ViewerShape } from "../snapshot/types.js";

type Obstacle = Exclude<ViewerShape, { kind: "label" | "polyline" }>;
type Bounds = { x: number; y: number; width: number; height: number };

function sampleLine(line: PolylineShape) {
  return getPolyline2DPoints(line.points, {
    closed: line.closed,
    smooth: line.smooth,
    samplesPerSegment: 18,
  });
}

// Use a fixed scale so minimum pixel sizes in the 2D renderer don't become metres.
const ppm = 100;

/** Centre a visiting course without rescaling it. Supply unrotated obstacle
 * bounds in local pixels at the requested pixels per metre. Return null to skip
 * an obstacle. A cached centreline in metres can replace the default sampler.
 */
export function getAlkmaarPlacement(
  design: Pick<TrackDesign, "field" | "shapes">,
  getShapeLocalBounds: (shape: Obstacle, ppm: number) => Bounds | null,
  centreline: (line: PolylineShape) => readonly PolylinePoint[] = sampleLine
) {
  let tooLarge = false;
  const offset: [number, number, number] = [0, 0, 0];
  // Native venue layouts may intentionally cross the banking. Preserve those coordinates.
  if (design.field.venue === "alkmaar") return { field: design.field, offset };
  const field = { ...design.field, ...alkmaarDimensions };
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  function include(x: number, y: number) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  for (const shape of design.shapes) {
    // Annotations travel with the course but never displace the flying area.
    if (shape.kind === "label") continue;
    if (shape.kind === "polyline") {
      // Use the centerline for both sections so stroke width cannot shift the course.
      for (const p of centreline(shape)) include(p.x, p.y);
      for (const p of shape.leadIn ?? []) include(p.x, p.y);
      continue;
    }
    const bounds = getShapeLocalBounds(shape, ppm);
    if (!bounds) continue;
    const angle = (shape.rotation * Math.PI) / 180,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    for (const x of [bounds.x, bounds.x + bounds.width]) {
      for (const y of [bounds.y, bounds.y + bounds.height]) {
        include(
          shape.x + (x * cos - y * sin) / ppm,
          shape.y + (x * sin + y * cos) / ppm
        );
      }
    }
  }
  if ([minX, minY, maxX, maxY].every(Number.isFinite)) {
    tooLarge = maxX - minX > field.width || maxY - minY > field.height;
    offset[0] = (field.width - minX - maxX) / 2;
    offset[2] = (field.height - minY - maxY) / 2;
  }
  return { field, offset, tooLarge };
}
