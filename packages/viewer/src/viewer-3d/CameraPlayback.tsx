import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls } from "three-stdlib";
import { PRESENTATION_FOV } from "./presentation-camera";
import { RaceLabels } from "../i18n/race-labels";
import { createFpvFlightPath } from "../lib/track/fpv-camera";
import {
  advanceFpvProgress,
  normalizeFpvSettings,
} from "../lib/track/fpv-settings";
import type { Shape } from "../types";
import type { ViewerFlyThrough } from "../viewer-options";

type Mode = "orbit" | "rotate" | "top" | "flight" | "paused";

export function useCameraPlayback(
  shapes: Shape[],
  options: ViewerFlyThrough | undefined,
  autoRotate: boolean,
  showCameraControls: boolean,
  revision: string
) {
  const enabled = !!options;
  const { raceLineId, loop = false, autoplay = false } = options ?? {};
  const path = useMemo(() => {
    if (!enabled) return null;
    for (const shape of shapes) {
      if (
        shape.kind !== "polyline" ||
        (raceLineId !== undefined && shape.id !== raceLineId)
      )
        continue;
      const flight = createFpvFlightPath(shape, loop);
      if (flight) return flight;
    }
    return null;
  }, [enabled, shapes, raceLineId, loop]);
  const initial: Mode =
    path && autoplay ? "flight" : autoRotate ? "rotate" : "orbit";
  // A new route or host request supersedes local button state before the next frame.
  const [request, setRequest] = useState({ initial, path, revision });
  const [mode, setMode] = useState<Mode>(initial);
  if (
    request.path !== path ||
    request.initial !== initial ||
    request.revision !== revision
  ) {
    setRequest({ initial, path, revision });
    setMode(request.revision !== revision ? "orbit" : initial);
  } else if (
    !showCameraControls &&
    (mode === "top" || (mode === "rotate" && !autoRotate))
  ) {
    setMode("orbit");
  } else if (mode === "paused" && options?.showControls === false) {
    setMode("flight");
  }
  const flying = !!path && (mode === "flight" || mode === "paused");
  return {
    mode,
    setMode,
    flying,
    locked: flying || mode === "top",
    path,
    loop,
    settings: normalizeFpvSettings(options),
  };
}
type Playback = ReturnType<typeof useCameraPlayback>;

export function CameraButtons({
  playback,
  showCameraControls,
  showFlightControls,
}: {
  playback: Playback;
  showCameraControls: boolean;
  showFlightControls: boolean;
}) {
  const labels = useContext(RaceLabels);
  const { mode, setMode, flying, path } = playback;
  if (
    flying
      ? !showFlightControls
      : !showCameraControls && !(path && showFlightControls)
  )
    return null;
  const button =
    "pointer-events-auto min-h-11 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-primary focus-visible:outline-2";
  return (
    <div
      data-camera-controls=""
      className="pointer-events-none absolute right-2 bottom-2 left-2 flex flex-wrap gap-1"
    >
      {flying ? (
        <>
          <button
            className={button}
            type="button"
            onClick={() => setMode(mode === "flight" ? "paused" : "flight")}
          >
            {mode === "flight" ? labels.pauseFlight : labels.resumeFlight}
          </button>
          <button
            className={button}
            type="button"
            onClick={() => setMode("orbit")}
          >
            {labels.stopFlight}
          </button>
        </>
      ) : (
        <>
          {showCameraControls &&
            (["top", "rotate"] as const).map((value) => (
              <button
                type="button"
                key={value}
                className={button}
                aria-pressed={mode === value}
                onClick={() => setMode(mode === value ? "orbit" : value)}
              >
                {value === "top" ? labels.topView : labels.rotate}
              </button>
            ))}
          {showFlightControls && path && (
            <button
              type="button"
              className={button}
              onClick={() => setMode("flight")}
            >
              {labels.flyThrough}
            </button>
          )}
        </>
      )}
    </div>
  );
}

const vertical = new THREE.Vector3(0, 1, 0);
export function CameraPlayback({
  playback,
  controls,
  offset,
  center,
  extent,
  active,
}: {
  playback: Playback;
  controls: { current: OrbitControls | null };
  offset: [number, number, number];
  center: [number, number];
  extent: { width: number; height: number };
  active: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const { path, mode, locked, flying, setMode, settings, loop } = playback;
  const progress = useRef(0);
  const bank = useRef(0);
  const first = useRef(true);
  useLayoutEffect(() => {
    progress.current = 0;
    bank.current = 0;
  }, [path, flying]);
  useLayoutEffect(() => {
    first.current = true;
  }, [mode, active, path]);
  // OrbitControls owns the camera outside the two fixed views. Preserve the
  // visitor's actual orbit, including a custom host pose or manual pan.
  useLayoutEffect(() => {
    if (!locked || !(camera instanceof THREE.PerspectiveCamera)) return;
    const { position, quaternion, up, fov, near, far } = camera.clone();
    return () => {
      camera.position.copy(position);
      camera.quaternion.copy(quaternion);
      camera.up.copy(up);
      Object.assign(camera, { fov, near, far });
      camera.updateProjectionMatrix();
    };
  }, [locked, camera]);
  useFrame(({ camera }, delta) => {
    if (!active || !(camera instanceof THREE.PerspectiveCamera)) return;
    const dt = first.current ? 0 : Math.min(delta, 0.1);
    first.current = false;
    if (mode === "rotate" && controls.current) {
      // One revolution per minute, independent of display refresh rate.
      const { target } = controls.current;
      camera.position
        .sub(target)
        .applyAxisAngle(vertical, (-dt * Math.PI) / 30)
        .add(target);
      camera.lookAt(target);
    }
    if (!locked) return;
    if (mode === "top") {
      const distance =
        (1.25 * Math.max(extent.width / camera.aspect, extent.height)) /
        (2 * Math.tan(THREE.MathUtils.degToRad(PRESENTATION_FOV / 2)));
      camera.position.set(center[0], distance, center[1]);
      camera.up.set(0, 0, -1);
      camera.lookAt(center[0], 0, center[1]);
      camera.far = Math.max(500, distance * 2);
      camera.fov = PRESENTATION_FOV;
      camera.updateProjectionMatrix();
      return;
    }
    if (!path) return;
    if (mode === "flight") {
      progress.current = advanceFpvProgress(
        progress.current,
        dt,
        path.playbackLength,
        settings.speedMps,
        loop && path.closed
      );
    }
    const pose = path.poseAt(
      progress.current,
      bank.current,
      mode === "paused" ? 0 : dt,
      settings
    );
    bank.current = pose.bankAngle;
    camera.position.copy(pose.position);
    camera.up.copy(pose.up);
    camera.lookAt(pose.lookTarget);
    camera.rotateZ(pose.bankAngle);
    camera.position.x += offset[0];
    camera.position.z += offset[2];
    if (camera.fov !== settings.fov || camera.near !== 0.03) {
      camera.fov = settings.fov;
      camera.near = 0.03;
      camera.updateProjectionMatrix();
    }
    if (progress.current >= 1) setMode("orbit");
  });
  return null;
}
