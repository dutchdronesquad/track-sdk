"use client";

import { Circle, Group, Line, Rect, Text } from "react-konva";
import { getFrameGateLayout } from "@trackdraw/schema/geometry/frame-gate";
import { getFrameGateSizeLabel } from "../../../../lib/track/frame-gate-label";
import { m2px, type MeasurementUnitSystem } from "../../../../lib/track/units";
import type { GateShape } from "../../../../lib/types";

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
  const LABEL_COLOR = isDark ? "#94a3b8" : "#64748b";
  const label = getFrameGateSizeLabel(shape, unitSystem);
  if (!label) return null;

  const layout = getFrameGateLayout(shape);
  const angle = ((shape.rotation ?? 0) * Math.PI) / 180;
  const halfWidth = m2px(layout.outerWidth, ppm) / 2;
  const halfDepth = Math.max(m2px(layout.thick, ppm), 1) / 2;
  const halfExtentY =
    Math.abs(Math.sin(angle)) * halfWidth +
    Math.abs(Math.cos(angle)) * halfDepth;

  const fontSize = Math.min(16, Math.max(7, ppm * 0.16));
  const glyph = fontSize * 0.9;
  const padX = fontSize * 0.6;
  const gap = fontSize * 0.4;
  const textWidth = label.text.length * fontSize * 0.6;
  const height = fontSize * 1.7;
  const width = padX * 2 + glyph + gap + textWidth;
  const y = -(halfExtentY + fontSize * 0.8 + height / 2);
  const glyphX = -width / 2 + padX + glyph / 2;
  const r = glyph / 2;

  let icon;
  if (label.profile === "hoop") {
    icon = (
      <Circle x={glyphX} radius={r} stroke={LABEL_COLOR} strokeWidth={1} />
    );
  } else if (label.profile === "hexagon") {
    const points = Array.from({ length: 6 }, (_, index) => {
      const a = (index * Math.PI) / 3;
      return [glyphX + r * Math.cos(a), r * Math.sin(a)];
    }).flat();
    icon = <Line points={points} closed stroke={LABEL_COLOR} strokeWidth={1} />;
  } else {
    icon = (
      <Rect
        x={glyphX - r * 0.85}
        y={-r * 0.85}
        width={r * 1.7}
        height={r * 1.7}
        stroke={LABEL_COLOR}
        strokeWidth={1}
      />
    );
  }

  return (
    <Group y={y} listening={false}>
      <Rect
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        cornerRadius={height / 2}
        fill={isDark ? "#0f172a" : "#ffffff"}
        opacity={0.92}
        stroke={isDark ? "#334155" : "#cbd5e1"}
        strokeWidth={1}
      />
      {icon}
      <Text
        x={glyphX + r + gap}
        y={-fontSize / 2}
        text={label.text}
        fontSize={fontSize}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={LABEL_COLOR}
      />
    </Group>
  );
}
