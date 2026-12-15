// Kept in sync with the Studio tunnel renderer.
import { useEffect, useMemo, type Ref } from "react";
import type * as THREE from "three";
import { TUNNEL_DEFAULT_COLOR } from "../../lib/track/shape2d";
import { createTunnelGeometry } from "./tunnel-geometry";
import type { TunnelShape } from "../../lib/types";

export function Tunnel3D({
  shape,
  selected = false,
  outerRef,
}: {
  shape: TunnelShape;
  selected?: boolean;
  outerRef?: Ref<THREE.Group>;
}) {
  const { profile, width, height, length, thick } = shape;
  const geometry = useMemo(
    () => createTunnelGeometry({ profile, width, height, length, thick }),
    [profile, width, height, length, thick]
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const color = shape.color ?? TUNNEL_DEFAULT_COLOR;
  return (
    <group
      ref={outerRef}
      position={[shape.x, 0, shape.y]}
      rotation={[0, (-(shape.rotation + 180) * Math.PI) / 180, 0]}
    >
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.8}
          metalness={0}
          emissive={selected ? "#60a5fa" : color}
          emissiveIntensity={selected ? 0.3 : 0.04}
        />
      </mesh>
    </group>
  );
}
