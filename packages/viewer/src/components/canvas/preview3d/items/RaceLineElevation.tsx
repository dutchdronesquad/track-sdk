import { arrowDistances } from "@trackdraw/schema/geometry/race-line-arrows";
import { SceneLabel } from "../SceneLabel";
import { RaceLabels } from "../../../../i18n/race-labels";
import { createLeadIn3D } from "../../../../lib/track/lead-in-3d";
import { POLYLINE_3D_HEIGHT_OFFSET } from "../../../../lib/track/constants";
import { createContext, useContext, useEffect, useMemo } from "react";
import * as THREE from "three";

import type { PolylineShape } from "../../../../lib/types";

export const RaceLineCurtainVisible = createContext(true);
function StartPill({
  point,
  finish = false,
}: {
  point: THREE.Vector3;
  finish?: boolean;
}) {
  const labels = useContext(RaceLabels);
  const start = finish
    ? "⚑ " + labels.raceLineStartFinish
    : labels.raceLineStart!;
  return (
    <SceneLabel
      label={start}
      position={[point.x, point.y + 0.85, point.z]}
      width={finish ? 492 : 256}
    />
  );
}

export function RaceLineElevation({
  tube,
  shape,
  dark,
}: {
  tube: THREE.TubeGeometry;
  shape: PolylineShape;
  dark: boolean;
}) {
  const showCurtain = useContext(RaceLineCurtainVisible);
  const entry = useMemo(() => {
    const branch = shape.leadIn;
    return branch ? createLeadIn3D(branch, POLYLINE_3D_HEIGHT_OFFSET) : null;
  }, [shape]);
  useEffect(
    () => () => {
      entry?.traverse((child) => {
        if (child instanceof THREE.Line || child instanceof THREE.Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
    },
    [entry]
  );
  const { curtain, trace, arrows, first } = useMemo(() => {
    const {
      path: curve,
      tubularSegments,
      radialSegments,
      radius,
    } = tube.parameters;
    const ringColors = tube.getAttribute("color");
    const positions: number[] = [],
      ground: number[] = [],
      colors: number[] = [],
      groundColors: number[] = [],
      indices: number[] = [];
    const first = curve.getPointAt(0);
    for (let i = 0; i <= tubularSegments; i++) {
      const { x, y, z } = curve.getPointAt(i / tubularSegments);
      const c = new THREE.Color().fromBufferAttribute(
        ringColors,
        i * (radialSegments + 1)
      );
      positions.push(x, y, z, x, 0.025, z);
      ground.push(x, 0.025, z);
      colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
      groundColors.push(c.r, c.g, c.b);
      const j = i * 2;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const curtain = new THREE.BufferGeometry();
    curtain.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    curtain.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    curtain.setIndex(indices);
    const trace = new THREE.BufferGeometry();
    trace.setIndex(
      Array.from({ length: tubularSegments }, (_, i) => [i, i + 1]).flat()
    );
    trace.setAttribute("position", new THREE.Float32BufferAttribute(ground, 3));
    trace.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(groundColors, 3)
    );
    const arrows = new THREE.BufferGeometry();
    const vertices: number[] = [];
    if (shape.showArrows) {
      const length = curve.getLength();
      const spacing = Math.max(1, shape.arrowSpacing ?? 15);
      const size = Math.max(0.22, radius * 3);
      for (const d of arrowDistances(length, spacing, shape.closed ?? false)) {
        const center = curve.getPointAt(d / length);
        center.y += radius + 0.015;
        const forward = curve.getTangentAt(d / length);
        const side = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
        for (const sign of [-1, 1]) {
          const tip = center.clone().addScaledVector(forward, size * 0.6);
          const end = center
            .clone()
            .addScaledVector(forward, -size * 0.6)
            .addScaledVector(side, sign * size);
          const inner = tip.clone().addScaledVector(forward, -size * 0.55);
          const back = end.clone().addScaledVector(forward, -size * 0.55);
          for (const point of [tip, end, inner, inner, end, back])
            vertices.push(point.x, point.y, point.z);
        }
      }
    }
    arrows.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );
    return { curtain, trace, arrows, first };
  }, [tube, shape.arrowSpacing, shape.showArrows, shape.closed]);
  useEffect(
    () => () => {
      curtain.dispose();
      trace.dispose();
      arrows.dispose();
    },
    [curtain, trace, arrows]
  );
  return (
    <>
      <mesh visible={showCurtain} geometry={curtain} raycast={() => null}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.15}
          depthWrite={false}
          side={THREE.DoubleSide}
          forceSinglePass
          toneMapped={false}
        />
      </mesh>
      <lineSegments geometry={trace} raycast={() => null}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.6}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      {shape.showArrows && (
        <mesh geometry={arrows} raycast={() => null}>
          <meshBasicMaterial
            color={dark ? "#fff" : "#0f172a"}
            side={THREE.DoubleSide}
            transparent
            opacity={0.35}
            depthWrite={false}
            forceSinglePass
          />
        </mesh>
      )}
      {entry && (
        <>
          <primitive object={entry} />
          <StartPill
            point={new THREE.Vector3().fromBufferAttribute(
              entry.geometry.getAttribute("position"),
              0
            )}
          />
        </>
      )}
      {shape.closed && <StartPill point={first} finish={!!entry} />}
    </>
  );
}
