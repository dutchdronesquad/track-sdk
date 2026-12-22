import { useEffect, useMemo } from "react";
import * as THREE from "three";
export function SceneLabel({
  label,
  width,
  position,
}: {
  label: string;
  width: number;
  position: [number, number, number];
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, 96, 48);
    ctx.fill();
    ctx.font = "bold 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(label, width / 2, 50, width - 28);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [label, width]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite
      renderOrder={3}
      position={position}
      scale={[(width * 0.02475) / 96, 0.02475, 1]}
      raycast={() => null}
    >
      <spriteMaterial
        map={texture}
        sizeAttenuation={false}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
