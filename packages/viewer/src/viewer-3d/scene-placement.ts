import { getPolyline2DDerived } from "../lib/track/polyline-derived";
import { getShapeLocalBounds } from "../components/canvas/renderers/shape-bounds";
import type { TrackDesign } from "../types";
import { getAlkmaarPlacement } from "@trackdraw/schema/geometry/venue-placement";
import type { ViewerScene } from "../viewer-options";

export function getScenePlacement(
  design: TrackDesign,
  scene: Exclude<ViewerScene, "auto">
) {
  if (scene !== "alkmaar")
    return {
      field: design.field,
      offset: [0, 0, 0] as [number, number, number],
    };
  return getAlkmaarPlacement(
    design,
    getShapeLocalBounds,
    (line) => getPolyline2DDerived(line).smoothPoints
  );
}
