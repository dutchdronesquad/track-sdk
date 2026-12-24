import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls } from "three-stdlib";
import { PRESENTATION_FOV } from "./presentation-camera";
import { ViewerIcon } from "../components/ViewerIcon";
import { RaceLabels } from "../i18n/race-labels";
import { createFpvFlightPath } from "../lib/track/fpv-camera";
import {
  advanceFpvProgress,
  normalizeFpvSettings,
} from "../lib/track/fpv-settings";
import type { Shape } from "../types";
import type { ViewerFlyThrough } from "../viewer-options";

import type { CameraMode as Mode, Controller } from "../controller";

export function useCameraPlayback(
  shapes: Shape[],
  options: ViewerFlyThrough | undefined,
  autoRotate: boolean,
  revision: string,
  controller?: Controller,
  active = true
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
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const initial: Mode = reduced
    ? "orbit"
    : path && autoplay
      ? "flight"
      : autoRotate
        ? "rotate"
        : "orbit";
  // A new route or host request supersedes local button state before the next frame.
  const [request, setRequest] = useState(() => ({
    initial,
    path,
    revision,
    timeline: createTimeline(),
  }));
  const { timeline } = request;
  const [mode, setMode] = useState<Mode>(initial);
  if (
    request.path !== path ||
    request.initial !== initial ||
    request.revision !== revision
  ) {
    setRequest({ initial, path, revision, timeline: createTimeline() });
    setMode(request.revision !== revision ? "orbit" : initial);
  }
  if (!active && mode === "flight") setMode("paused");
  const flying = !!path && (mode === "flight" || mode === "paused");
  const [override, setOverride] = useState<{ base?: number; speed: number }>();
  if (override && override.base !== options?.speed) setOverride(undefined);
  const settings = normalizeFpvSettings({
    ...options,
    speedMps: override?.speed ?? options?.speed,
  });

  useLayoutEffect(
    () =>
      controller?.bindSpeed((speed) =>
        setOverride({ speed, base: options?.speed })
      ),
    [controller, options?.speed]
  );
  const durationSeconds = path ? path.playbackLength / settings.speedMps : 0;
  useLayoutEffect(() => {
    if (!controller) return;
    controller.update({
      cameraReady: active,
      cameraMode: mode,
      flightAvailable: !!path,
      durationSeconds,
      speedMps: settings.speedMps,
      timeSeconds: flying ? timeline.position() * durationSeconds : 0,
    });
    if (!active) return;
    return controller.bind((next, position) => {
      if (position !== undefined) timeline.seek(position);
      setMode(next);
    });
  }, [
    active,
    mode,
    path,
    durationSeconds,
    timeline,
    controller,
    flying,
    settings.speedMps,
  ]);
  useLayoutEffect(() => {
    if (!flying) {
      timeline.takeSeek();
      timeline.update(0, 0);
    }
  }, [timeline, flying, path]);
  return {
    mode,
    timeline,
    setMode,
    flying,
    locked: flying || mode === "top",
    path,
    loop,
    settings,
    controller,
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
  const {
    mode,
    setMode,
    flying,
    path,
    timeline: { slider, elapsed, seek },
  } = playback;
  if (
    flying
      ? !showFlightControls
      : !showCameraControls && !(path && showFlightControls)
  )
    return null;
  const paused = mode === "paused";
  const duration = path ? path.playbackLength / playback.settings.speedMps : 0;
  return (
    <div data-camera-controls="" data-flight={flying || undefined}>
      {flying ? (
        <>
          <button
            key="play"
            className="viewer-play"
            type="button"
            title={paused ? labels.resumeFlight : labels.pauseFlight}
            onClick={() => setMode(paused ? "flight" : "paused")}
          >
            <ViewerIcon name={paused ? "play" : "pause"} />
            <span className="sr-only">
              {paused ? labels.resumeFlight : labels.pauseFlight}
            </span>
          </button>
          <span className="viewer-clock">
            <span ref={elapsed}>0:00</span>
            <span className="viewer-duration"> / {clock(duration)}</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.001"
            defaultValue="0"
            aria-label={labels.flightPosition}
            ref={slider}
            onInput={(event) => {
              seek(event.currentTarget.valueAsNumber);
              setMode("paused");
            }}
          />
          <button
            type="button"
            title={labels.stopFlight}
            onClick={() => setMode("orbit")}
          >
            <ViewerIcon name="stop" />
            <span className="sr-only">{labels.stopFlight}</span>
          </button>
        </>
      ) : (
        <>
          {showCameraControls &&
            (["top", "rotate"] as const).map((value) => {
              const label = value === "top" ? labels.topView : labels.rotate;
              return (
                <button
                  type="button"
                  key={value}
                  title={label}
                  aria-label={label}
                  aria-pressed={mode === value}
                  onClick={() => setMode(mode === value ? "orbit" : value)}
                >
                  <ViewerIcon name={value} />
                  <span>{label}</span>
                </button>
              );
            })}
          {showFlightControls && path && (
            <button
              key="play"
              className="viewer-play"
              type="button"
              onClick={() => setMode("flight")}
            >
              <ViewerIcon name="play" />
              <span>{labels.flyThrough}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

// The DOM controls and the WebGL canvas are separate React roots. Keep
// playback time local to one viewer without rendering React on every frame.
function createTimeline() {
  let input: HTMLInputElement | null = null;
  let label: HTMLSpanElement | null = null;
  let requested: number | undefined;
  let position = 0;
  return {
    position: () => requested ?? position,
    slider(node: HTMLInputElement | null) {
      input = node;
    },
    elapsed(node: HTMLSpanElement | null) {
      label = node;
    },
    seek(value: number) {
      requested = value;
    },
    takeSeek() {
      const position = requested;
      requested = undefined;
      return position;
    },
    update(progress: number, duration: number) {
      position = progress;
      if (!input || !label) return;
      const time = clock(progress * duration);
      if (label.textContent !== time) label.textContent = time;
      if (input.getAttribute("aria-valuetext") !== time)
        input.setAttribute("aria-valuetext", time);
      const rounded = progress.toFixed(3);
      if (input.valueAsNumber !== Number(rounded)) input.value = rounded;
      const fill = Number(rounded) * 100 + "%";
      if (input.style.getPropertyValue("--played") !== fill)
        input.style.setProperty("--played", fill);
    },
  };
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
  const { timeline } = playback;
  const lastReport = useRef(-Infinity);
  const progress = useRef(0);
  const bank = useRef(0);
  const first = useRef(true);
  useLayoutEffect(() => {
    progress.current = 0;
    bank.current = 0;
    lastReport.current = -Infinity;
    timeline.update(0, 0);
  }, [path, flying, timeline]);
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
    const seek = timeline.takeSeek();
    if (seek !== undefined) {
      progress.current = seek;
      bank.current = 0;
    }
    if (mode === "flight") {
      progress.current = advanceFpvProgress(
        progress.current,
        dt,
        path.playbackLength,
        settings.speedMps,
        loop && path.closed
      );
    }
    timeline.update(progress.current, path.playbackLength / settings.speedMps);
    if (playback.controller) {
      const now = performance.now();
      if (
        seek !== undefined ||
        now - lastReport.current >= 100 ||
        progress.current >= 1
      ) {
        lastReport.current = now;
        playback.controller.update({
          timeSeconds:
            (progress.current * path.playbackLength) / settings.speedMps,
        });
      }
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
    if (mode === "flight" && progress.current >= 1) {
      playback.controller?.finish();
      setMode("orbit");
    }
  });
  return null;
}
