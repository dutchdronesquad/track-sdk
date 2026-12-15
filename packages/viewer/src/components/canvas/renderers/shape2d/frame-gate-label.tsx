"use client";

import { Circle, Line, Rect } from "react-konva";
import { getFrameGateLayout } from "@trackdraw/schema/geometry/frame-gate";
import { getFrameGateSizeLabel } from "../../../../lib/track/frame-gate-label";
import { m2px, type MeasurementUnitSystem } from "../../../../lib/track/units";
import type { GateShape } from "../../../../lib/types";
import { getRotatedHalfExtentY, renderSizeTag } from "./size-tag";

/**
 * Upright tag with a profile glyph and the clear opening. All three closed
 * frames share the same top-down bar, so the tag tells them apart. Render it
 * outside the item's rotated group so the text stays level.
 */
export function renderFrameGateLabel(
  shape: GateShape,
  ppm: number,
  unitSystem: MeasurementUnitSystem,
  isDark = false
) {
  const label = getFrameGateSizeLabel(shape, unitSystem);
  if (!label) return null;

  const layout = getFrameGateLayout(shape);
  const halfExtentY = getRotatedHalfExtentY(
    shape.rotation ?? 0,
    m2px(layout.outerWidth, ppm) / 2,
    Math.max(m2px(layout.thick, ppm), 1) / 2
  );

  return renderSizeTag({
    halfExtentY,
    isDark,
    ppm,
    text: label.text,
    glyph: ({ x, radius: r, color }) => {
      if (label.profile === "hoop") {
        return <Circle x={x} radius={r} stroke={color} strokeWidth={1} />;
      }
      if (label.profile === "hexagon") {
        const points = Array.from({ length: 6 }, (_, index) => {
          const a = (index * Math.PI) / 3;
          return [x + r * Math.cos(a), r * Math.sin(a)];
        }).flat();
        return <Line points={points} closed stroke={color} strokeWidth={1} />;
      }
      return (
        <Rect
          x={x - r * 0.85}
          y={-r * 0.85}
          width={r * 1.7}
          height={r * 1.7}
          stroke={color}
          strokeWidth={1}
        />
      );
    },
  });
}
