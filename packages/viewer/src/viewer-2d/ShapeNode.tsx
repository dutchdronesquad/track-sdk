"use client";

import { memo } from "react";
import { Group } from "react-konva";
import { m2px, type MeasurementUnitSystem } from "../lib/track/units";
import { getShapeCanvasRenderRotationOffset } from "../lib/track/items/registry";
import {
  renderLockedIndicator,
  renderShape2D,
} from "../components/canvas/renderers/shape2d";
import { renderFrameGateLabel } from "../components/canvas/renderers/shape2d/frame-gate-label";
import { renderTunnelLabel } from "../components/canvas/renderers/shape2d/tunnel-label";
import { PolylineShape } from "../components/canvas/viewer/PolylineShape";
import type { Shape } from "../types";

interface ViewerShapeNodeProps {
  designPpm: number;
  isDark: boolean;
  isPrimaryPolyline: boolean;
  shape: Shape;
  unitSystem: MeasurementUnitSystem;
  zmax: number;
  zmin: number;
}

function ViewerShapeNodeComponent({
  designPpm,
  isDark,
  isPrimaryPolyline,
  shape,
  unitSystem,
  zmax,
  zmin,
}: ViewerShapeNodeProps) {
  const frameGate = shape.kind === "gate" && shape.frameProfile ? shape : null;
  const tunnel = shape.kind === "tunnel" ? shape : null;
  const node = (
    <Group
      x={m2px(shape.kind === "polyline" ? 0 : shape.x, designPpm)}
      y={m2px(shape.kind === "polyline" ? 0 : shape.y, designPpm)}
      rotation={shape.rotation + getShapeCanvasRenderRotationOffset(shape)}
      listening={false}
    >
      <Group opacity={shape.locked ? 0.58 : 1} listening={false}>
        {renderShape2D(shape, false, designPpm)}
        {shape.kind === "polyline" && (
          <PolylineShape
            designPpm={designPpm}
            isPrimaryPolyline={isPrimaryPolyline}
            path={shape}
            zmax={zmax}
            zmin={zmin}
          />
        )}
      </Group>
      {shape.locked && renderLockedIndicator(shape, false, designPpm)}
    </Group>
  );
  const tagged = frameGate ?? tunnel;
  if (!tagged) return node;
  return (
    <>
      {node}
      <Group
        x={m2px(tagged.x, designPpm)}
        y={m2px(tagged.y, designPpm)}
        listening={false}
      >
        {frameGate
          ? renderFrameGateLabel(frameGate, designPpm, unitSystem, isDark)
          : tunnel
            ? renderTunnelLabel(tunnel, designPpm, unitSystem, isDark)
            : null}
      </Group>
    </>
  );
}

export const ShapeNode = memo(ViewerShapeNodeComponent);
