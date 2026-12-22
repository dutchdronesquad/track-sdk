import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { attachScenery } from "../lib/track/scenery";
import type { FieldSpec } from "../types";

export function Scenery({
  field: { width, height, ceilingHeight, gridStep },
  mode,
  quality,
  showGrid = false,
  safetyNets = true,
}: {
  field: FieldSpec;
  mode: "daylight" | "hall" | "alkmaar";
  quality: "low" | "full";
  showGrid?: boolean;
  safetyNets?: boolean;
}) {
  const scene = useThree((state) => state.scene);
  const current = useRef<ReturnType<typeof attachScenery> | null>(null);
  useLayoutEffect(() => {
    const scenery = attachScenery(
      scene,
      { width, height, ceilingHeight },
      quality,
      mode === "daylight" ? false : mode
    );
    current.current = scenery;
    return () => {
      current.current = null;
      scenery.dispose();
    };
  }, [scene, width, height, ceilingHeight, mode, quality]);
  useLayoutEffect(() => {
    current.current?.setGridProgress(showGrid ? 1 : 0, gridStep);
    current.current?.setNetProgress?.(safetyNets ? 1 : 0);
  }, [
    scene,
    width,
    height,
    ceilingHeight,
    mode,
    quality,
    showGrid,
    gridStep,
    safetyNets,
  ]);
  return null;
}
