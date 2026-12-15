import type { GateShape } from "../shape-types.js";

type FrameGate = Pick<
  GateShape,
  "width" | "height" | "thick" | "elevation" | "frameProfile"
>;
export type FramePoint = { x: number; y: number };

function positive(
  value: number | undefined,
  fallback: number,
  minimum: number
) {
  return Number.isFinite(value) ? Math.max(minimum, value!) : fallback;
}

/** Hoop diameter and hexagon flat-to-flat size share one independent dimension. */
export function normalizeFrameGateDimensions(shape: FrameGate) {
  const width = positive(shape.width, 0.5, 0.1);
  const height =
    shape.frameProfile === "rectangle"
      ? positive(shape.height, width, 0.1)
      : width;
  const thick = positive(shape.thick, 0.03, 0.005);
  return {
    width,
    height,
    thick,
    elevation: positive(shape.elevation, thick, thick),
  };
}

/** Local vertical plane: X across the gate, Y above the floor; thickness is external to the clear opening. */
export function getFrameGateLayout(shape: FrameGate) {
  const dimensions = normalizeFrameGateDimensions(shape);
  const { width, height, thick, elevation } = dimensions;
  const centerY = elevation + height / 2;
  let inner: FramePoint[];
  let outer: FramePoint[];
  let outerWidth: number;
  if (shape.frameProfile === "rectangle") {
    const corners = (w: number, h: number) => [
      { x: -w / 2, y: centerY - h / 2 },
      { x: w / 2, y: centerY - h / 2 },
      { x: w / 2, y: centerY + h / 2 },
      { x: -w / 2, y: centerY + h / 2 },
    ];
    inner = corners(width, height);
    outer = corners(width + 2 * thick, height + 2 * thick);
    outerWidth = width + 2 * thick;
  } else {
    const hexagon = shape.frameProfile === "hexagon";
    const segments = hexagon ? 6 : 96;
    const radiusFactor = hexagon ? 1 / Math.cos(Math.PI / 6) : 1;
    const ring = (radius: number) =>
      Array.from({ length: segments }, (_, index) => {
        const angle = (index * 2 * Math.PI) / segments;
        return {
          x: radius * Math.cos(angle),
          y: centerY + radius * Math.sin(angle),
        };
      });
    inner = ring((width / 2) * radiusFactor);
    outer = ring((width / 2 + thick) * radiusFactor);
    outerWidth = (width + 2 * thick) * radiusFactor;
  }
  return {
    ...dimensions,
    inner,
    outer,
    outerWidth,
    outerHeight: height + 2 * thick,
    centerY,
    bottomY: elevation - thick,
    topY: elevation + height + thick,
    clearWidth:
      shape.frameProfile === "hexagon" ? width / Math.cos(Math.PI / 6) : width,
  };
}
