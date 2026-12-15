import type { TunnelShape } from "../shape-types.js";
import { getFrameGateLayout } from "./frame-gate.js";

type TunnelDimensions = Pick<
  TunnelShape,
  "width" | "height" | "length" | "thick" | "profile"
>;
type PlacedTunnel = Pick<TunnelShape, "length" | "x" | "y" | "rotation">;
export type TunnelProfile = NonNullable<TunnelShape["profile"]>;

export const TUNNEL_DEFAULT_WIDTH = 0.6;
export const TUNNEL_DEFAULT_HEIGHT = 0.6;
export const TUNNEL_DEFAULT_LENGTH = 1;
export const TUNNEL_DEFAULT_THICKNESS = 0.02;
export const TUNNEL_MIN_SIZE = 0.1;
export const TUNNEL_MIN_THICKNESS = 0.005;

const FRAME_PROFILE = {
  rectangle: "rectangle",
  round: "hoop",
  hexagon: "hexagon",
} as const satisfies Record<TunnelProfile, string>;

function positive(
  value: number | undefined,
  fallback: number,
  minimum: number
) {
  return Number.isFinite(value) ? Math.max(minimum, value!) : fallback;
}

/**
 * Round tunnels use one diameter and hexagonal tunnels one flat-to-flat size,
 * so their height follows the width. Rectangles keep three independent sizes.
 */
export function normalizeTunnelDimensions(shape: TunnelDimensions) {
  const profile: TunnelProfile = shape.profile ?? "rectangle";
  const width = positive(shape.width, TUNNEL_DEFAULT_WIDTH, TUNNEL_MIN_SIZE);
  return {
    profile,
    width,
    height:
      profile === "rectangle"
        ? positive(shape.height, TUNNEL_DEFAULT_HEIGHT, TUNNEL_MIN_SIZE)
        : width,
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
 * axis (positive Z is the exit). The cross-section is the closed-frame contour
 * standing on the floor, so the clear opening starts one wall thickness up.
 */
export function getTunnelLayout(shape: TunnelDimensions) {
  const dimensions = normalizeTunnelDimensions(shape);
  const { profile, width, height, length, thick } = dimensions;
  const section = getFrameGateLayout({
    frameProfile: FRAME_PROFILE[profile],
    width,
    height,
    thick,
    elevation: thick,
  });
  return {
    ...dimensions,
    inner: section.inner,
    outer: section.outer,
    outerWidth: section.outerWidth,
    outerHeight: section.outerHeight,
    clearWidth: section.clearWidth,
    topY: section.topY,
    centerY: section.centerY,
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
  const length = positive(shape.length, TUNNEL_DEFAULT_LENGTH, TUNNEL_MIN_SIZE);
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
