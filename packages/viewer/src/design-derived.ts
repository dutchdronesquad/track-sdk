import { getDesignShapes } from "./lib/track/design";
import type { Shape, TrackDesign } from "./types";
export function getViewerDesignShapes(design: TrackDesign): Shape[] {
  return getDesignShapes(design);
}
