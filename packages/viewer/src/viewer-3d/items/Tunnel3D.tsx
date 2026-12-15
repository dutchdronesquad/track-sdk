// Kept in sync with the Studio tunnel renderer.
import { useMemo, type Ref } from "react";
import type * as THREE from "three";
import { getTunnelLayout } from "@trackdraw/schema/geometry/tunnel";
import { TUNNEL_DEFAULT_COLOR } from "../../lib/track/shape2d";
import type { TunnelShape } from "../../lib/types";

/** Two side walls and a roof around the clear opening; both ends stay open. */
export function getTunnel3DParts(shape: TunnelShape) {
  const layout = getTunnelLayout(shape);
  const { width, height, length, thick, outerWidth } = layout;
  const wallX = width / 2 + thick / 2;
  return {
    layout,
    parts: [
      {
        key: "wall-left",
        position: [-wallX, height / 2, 0] as const,
        size: [thick, height, length] as const,
      },
      {
        key: "wall-right",
        position: [wallX, height / 2, 0] as const,
        size: [thick, height, length] as const,
      },
      {
        key: "roof",
        position: [0, height + thick / 2, 0] as const,
        size: [outerWidth, thick, length] as const,
      },
    ],
  };
}

export function Tunnel3D({
  shape,
  selected = false,
  outerRef,
}: {
  shape: TunnelShape;
  selected?: boolean;
  outerRef?: Ref<THREE.Group>;
}) {
  const { width, height, length, thick } = shape;
  const { parts } = useMemo(
    () =>
      getTunnel3DParts({
        kind: "tunnel",
        id: "geometry",
        x: 0,
        y: 0,
        rotation: 0,
        width,
        height,
        length,
        thick,
      }),
    [width, height, length, thick]
  );
  const color = shape.color ?? TUNNEL_DEFAULT_COLOR;
  return (
    <group
      ref={outerRef}
      position={[shape.x, 0, shape.y]}
      rotation={[0, (-(shape.rotation + 180) * Math.PI) / 180, 0]}
    >
      {parts.map((part) => (
        <mesh
          key={part.key}
          position={[...part.position]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[...part.size]} />
          <meshStandardMaterial
            color={color}
            roughness={0.8}
            metalness={0}
            emissive={selected ? "#60a5fa" : color}
            emissiveIntensity={selected ? 0.3 : 0.04}
          />
        </mesh>
      ))}
    </group>
  );
}
