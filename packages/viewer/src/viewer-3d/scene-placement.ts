import { getPolyline2DDerived } from "../lib/track/polyline-derived";
import { getShapeLocalBounds } from "../components/canvas/renderers/shape-bounds";
import type { TrackDesign } from "../types";
import { alkmaarDimensions } from "@trackdraw/schema/geometry/alkmaar";
import type { ViewerScene } from "../viewer-options";

// Use a fixed scale so minimum pixel sizes in the 2D renderer don't become metres.
const ppm = 100;

export function getScenePlacement(
  design: TrackDesign,
  scene: Exclude<ViewerScene, "auto">
) {
  let tooLarge = false;
  const offset: [number, number, number] = [0, 0, 0];
  // Native venue layouts may intentionally cross the banking. Preserve those coordinates.
  if (scene !== "alkmaar" || design.field.venue === scene)
    return { field: design.field, offset };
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
      for (const p of getPolyline2DDerived(shape).smoothPoints)
        include(p.x, p.y);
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
