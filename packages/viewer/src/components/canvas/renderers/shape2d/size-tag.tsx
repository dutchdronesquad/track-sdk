"use client";

import type { ReactNode } from "react";
import { Group, Rect, Text } from "react-konva";

export type SizeTagGlyph = (props: {
  x: number;
  radius: number;
  color: string;
}) => ReactNode;

/**
 * Upright pill with a small glyph and a measurement, placed above an item.
 * Render it outside the item's rotated group so the text stays level.
 */
export function renderSizeTag({
  glyph,
  halfExtentY,
  isDark = false,
  ppm,
  text,
}: {
  glyph: SizeTagGlyph;
  halfExtentY: number;
  isDark?: boolean;
  ppm: number;
  text: string;
}) {
  const color = isDark ? "#94a3b8" : "#64748b";
  const fontSize = Math.min(16, Math.max(7, ppm * 0.16));
  const glyphSize = fontSize * 0.9;
  const padX = fontSize * 0.6;
  const gap = fontSize * 0.4;
  const textWidth = text.length * fontSize * 0.6;
  const height = fontSize * 1.7;
  const width = padX * 2 + glyphSize + gap + textWidth;
  const y = -(halfExtentY + fontSize * 0.8 + height / 2);
  const glyphX = -width / 2 + padX + glyphSize / 2;
  const radius = glyphSize / 2;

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
      {glyph({ x: glyphX, radius, color })}
      <Text
        x={glyphX + radius + gap}
        y={-fontSize / 2}
        text={text}
        fontSize={fontSize}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={color}
      />
    </Group>
  );
}

/** Vertical half-extent of a rotated local rectangle, for placing a tag above it. */
export function getRotatedHalfExtentY(
  rotationDeg: number,
  halfWidth: number,
  halfDepth: number
) {
  const angle = (rotationDeg * Math.PI) / 180;
  return (
    Math.abs(Math.sin(angle)) * halfWidth +
    Math.abs(Math.cos(angle)) * halfDepth
  );
}
