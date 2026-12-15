import { normalizeTunnelDimensions } from "@trackdraw/schema/geometry/tunnel";
import { formatMeasurement, type MeasurementUnitSystem } from "./units";
import type { TunnelShape } from "../types";

/** The clear opening in the profile's own terms, then the travel length. */
export function getTunnelSizeLabel(
  shape: TunnelShape,
  unitSystem: MeasurementUnitSystem = "metric"
): string {
  const { profile, width, height, length } = normalizeTunnelDimensions(shape);
  const format = (meters: number) =>
    formatMeasurement(meters, unitSystem, { precision: 2 });
  const opening =
    profile === "round"
      ? `Ø ${format(width)}`
      : profile === "hexagon"
        ? `${format(width)} flats`
        : `${format(width)} × ${format(height)}`;
  return `${opening} · ${format(length)}`;
}
