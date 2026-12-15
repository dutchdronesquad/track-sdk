import { normalizeFrameGateDimensions } from "@trackdraw/schema/geometry/frame-gate";
import { formatMeasurement, type MeasurementUnitSystem } from "./units";
import type { GateShape } from "../types";

type FrameProfile = NonNullable<GateShape["frameProfile"]>;

/** Size label shared by the 2D canvas tag: the clear opening in the project's units. */
export function getFrameGateSizeLabel(
  shape: GateShape,
  unitSystem: MeasurementUnitSystem = "metric"
): { profile: FrameProfile; text: string } | null {
  if (!shape.frameProfile) return null;
  const { width, height } = normalizeFrameGateDimensions(shape);
  const format = (meters: number) =>
    formatMeasurement(meters, unitSystem, { precision: 2 });

  if (shape.frameProfile === "hoop") {
    return { profile: "hoop", text: `Ø ${format(width)}` };
  }
  if (shape.frameProfile === "hexagon") {
    return { profile: "hexagon", text: `${format(width)} flats` };
  }
  return {
    profile: "rectangle",
    text: `${format(width)} × ${format(height)}`,
  };
}
