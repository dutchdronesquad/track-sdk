import { normalizeTunnelDimensions } from "@trackdraw/schema/geometry/tunnel";
import { formatMeasurement, type MeasurementUnitSystem } from "./units";
import type { TunnelShape } from "../types";

/** "W × H · L": the clear opening followed by the travel length. */
export function getTunnelSizeLabel(
  shape: TunnelShape,
  unitSystem: MeasurementUnitSystem = "metric"
): string {
  const { width, height, length } = normalizeTunnelDimensions(shape);
  const format = (meters: number) =>
    formatMeasurement(meters, unitSystem, { precision: 2 });
  return `${format(width)} × ${format(height)} · ${format(length)}`;
}
