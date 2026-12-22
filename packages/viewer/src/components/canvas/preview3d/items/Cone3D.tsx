"use client";

import { useMemo } from "react";
import type { ConeShape } from "../../../../lib/types";
import { ObstacleModel3D } from "../../../../viewer-3d/items/ObstacleModel3D";
import { createConeModel } from "../../../../lib/track/obstacle-models";

export function Cone3D({
  selected = false,
  shape,
}: {
  selected?: boolean;
  shape: ConeShape;
}) {
  const { color = "#f97316", radius = 0.2 } = shape;
  const model = useMemo(
    () => createConeModel({ radius, color }),
    [radius, color]
  );

  return (
    <group position={[shape.x, 0, shape.y]}>
      <ObstacleModel3D model={model} selected={selected} />
    </group>
  );
}
