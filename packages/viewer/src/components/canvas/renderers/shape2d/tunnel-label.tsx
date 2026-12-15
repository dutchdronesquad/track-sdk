"use client";

import { Group, Line } from "react-konva";
import { getTunnelLayout } from "@trackdraw/schema/geometry/tunnel";
import { getTunnelSizeLabel } from "../../../../lib/track/tunnel-label";
import { m2px, type MeasurementUnitSystem } from "../../../../lib/track/units";
import type { TunnelShape } from "../../../../lib/types";
import { getRotatedHalfExtentY, renderSizeTag } from "./size-tag";

/** Upright tag with the clear opening and travel length of a tunnel. */
export function renderTunnelLabel(
  shape: TunnelShape,
  ppm: number,
  unitSystem: MeasurementUnitSystem,
  isDark = false
) {
  const layout = getTunnelLayout(shape);
  const halfExtentY = getRotatedHalfExtentY(
    shape.rotation ?? 0,
    m2px(layout.outerWidth, ppm) / 2,
    m2px(layout.length, ppm) / 2
  );

  return renderSizeTag({
    halfExtentY,
    isDark,
    ppm,
    text: getTunnelSizeLabel(shape, unitSystem),
    glyph: ({ x, radius: r, color }) => (
      <Group x={x}>
        <Line
          points={[-r, -r * 0.7, r, -r * 0.7]}
          stroke={color}
          strokeWidth={1}
        />
        <Line
          points={[-r, r * 0.7, r, r * 0.7]}
          stroke={color}
          strokeWidth={1}
        />
        <Line
          points={[-r, -r * 0.7, -r, r * 0.7]}
          stroke={color}
          strokeWidth={1}
          dash={[1.5, 1.5]}
        />
        <Line
          points={[r, -r * 0.7, r, r * 0.7]}
          stroke={color}
          strokeWidth={1}
          dash={[1.5, 1.5]}
        />
      </Group>
    ),
  });
}
