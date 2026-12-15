import type { TunnelShape } from "../shape-types.js";

type TunnelDimensions = Pick<
  TunnelShape,
  "width" | "height" | "length" | "thick"
>;
type PlacedTunnel = TunnelDimensions &
  Pick<TunnelShape, "x" | "y" | "rotation">;

export const TUNNEL_DEFAULT_WIDTH = 0.6;
export const TUNNEL_DEFAULT_HEIGHT = 0.6;
export const TUNNEL_DEFAULT_LENGTH = 1;
export const TUNNEL_DEFAULT_THICKNESS = 0.02;
export const TUNNEL_MIN_SIZE = 0.1;
export const TUNNEL_MIN_THICKNESS = 0.005;

function positive(
  value: number | undefined,
  fallback: number,
  minimum: number
) {
  return Number.isFinite(value) ? Math.max(minimum, value!) : fallback;
}

/** Clear opening width/height and travel length are independent dimensions. */
export function normalizeTunnelDimensions(shape: TunnelDimensions) {
  return {
    width: positive(shape.width, TUNNEL_DEFAULT_WIDTH, TUNNEL_MIN_SIZE),
    height: positive(shape.height, TUNNEL_DEFAULT_HEIGHT, TUNNEL_MIN_SIZE),
    length: positive(shape.length, TUNNEL_DEFAULT_LENGTH, TUNNEL_MIN_SIZE),
    thick: positive(
      shape.thick,
      TUNNEL_DEFAULT_THICKNESS,
      TUNNEL_MIN_THICKNESS
    ),
  };
}

/**
 * Local layout: X across the opening, Y above the floor, Z along the travel
 * axis (positive Z is the exit). Two side walls and a roof sit outside the
 * clear opening; the floor is the ground itself.
 */
export function getTunnelLayout(shape: TunnelDimensions) {
  const dimensions = normalizeTunnelDimensions(shape);
  const { width, height, length, thick } = dimensions;
  return {
    ...dimensions,
    outerWidth: width + 2 * thick,
    outerHeight: height + thick,
    topY: height + thick,
    centerY: height / 2,
    entryZ: -length / 2,
    exitZ: length / 2,
  };
}

function round(value: number) {
  return Math.round(value * 1e9) / 1e9;
}

/**
 * Both opening planes on the field, in meters. The travel heading follows the
 * gate convention: rotation 0 flies towards negative Y. Rotating by 180°
 * swaps entry and exit.
 */
export function getTunnelOpenings(shape: PlacedTunnel) {
  const { length } = normalizeTunnelDimensions(shape);
  const radians = (shape.rotation * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const half = length / 2;
  return {
    entry: { x: round(shape.x - dx * half), y: round(shape.y - dy * half) },
    exit: { x: round(shape.x + dx * half), y: round(shape.y + dy * half) },
    direction: { x: round(dx), y: round(dy) },
    headingDeg: (((shape.rotation + 270) % 360) + 360) % 360,
  };
}
