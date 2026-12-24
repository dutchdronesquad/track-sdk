"use client";

import {
  CameraButtons,
  CameraPlayback,
  useCameraPlayback,
} from "./CameraPlayback";
import { alkmaarViewSize } from "../lib/track/alkmaar";
import { OrbitControls } from "@react-three/drei";
import { RaceLineCurtainVisible } from "../components/canvas/preview3d/items/RaceLineElevation";
import { CeilingOutline } from "../components/canvas/preview3d/CeilingOutline";
import { Scenery } from "./Scenery";
import { FlagMotion } from "./flag-motion";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { useIsTouchDevice } from "../hooks/use-mobile";
import {
  createAssetResolver,
  type AssetResolver,
} from "@trackdraw/schema/assets/asset-url";
import { getViewerDesignShapes } from "../design-derived";
import { SCENE_3D_THEME } from "../theme";
import type { TrackDesign } from "../types";
import {
  CameraAxisTracker,
  GradientSky,
  MemoShape3D,
  OrbitGroundConstraint,
  ORBIT_MAX_POLAR_ANGLE,
  ScreenshotHelper,
  TrackSurface3D,
  WheelBridge,
  type QuaternionState,
  useDesignTextureWarmup,
} from "./shared-scene";
import { AxisGizmoOverlay, FieldWatermark } from "./overlays";

import {
  fitPresentationCamera,
  getPresentationBounds,
} from "./presentation-camera";
import type { getScenePlacement } from "./scene-placement";
import type {
  ViewerCamera3D,
  ViewerScene,
  ViewerFlyThrough,
} from "../viewer-options";

export interface TrackViewer3DHandle {
  screenshot: () => string;
}

import { AssetErrorContext } from "../asset-errors";
import type { ViewerCameraPose, Controller } from "../controller";
export interface TrackViewer3DProps {
  controller?: Controller;
  placement: ReturnType<typeof getScenePlacement>;
  design: TrackDesign;
  presentation?: boolean;
  resetRevision?: string;
  unitSystem?: import("../types").MeasurementUnitSystem;
  environment?: Exclude<ViewerScene, "auto">;
  showFlightControls?: boolean;
  showRaceLine?: boolean;
  autoCurtain?: boolean;
  showGrid?: boolean;
  showRaceLineCurtain?: boolean;
  safetyNets?: boolean;
  theme?: "light" | "dark";
  showGizmo?: boolean;
  assetsBaseUrl?: string;
  assetResolver?: AssetResolver;
  active?: boolean;
  camera?: ViewerCamera3D;
  flyThrough?: ViewerFlyThrough;
  autoRotate?: boolean;
  showCameraControls?: boolean;
  gateBackColors?: Readonly<Record<string, string>>;
  onUnavailable(): void;
}

const TrackViewer3D = forwardRef<TrackViewer3DHandle, TrackViewer3DProps>(
  function TrackViewer3D(
    {
      design,
      placement,
      unitSystem,
      presentation = false,
      environment = design.field.venue ?? "grid",
      showGrid,
      showRaceLine = true,
      autoCurtain = true,
      showFlightControls = true,
      showRaceLineCurtain = true,
      safetyNets,
      controller,
      resetRevision = "0",
      theme = "light",
      showGizmo = true,
      assetsBaseUrl,
      assetResolver: resolveAsset,
      active = true,
      camera,
      flyThrough,
      autoRotate = false,
      showCameraControls = false,
      gateBackColors,
      onUnavailable,
    },
    ref
  ) {
    const assetResolver = useMemo(
      () => resolveAsset ?? createAssetResolver(assetsBaseUrl),
      [assetsBaseUrl, resolveAsset]
    );
    const manualRef = useRef(false);
    const geometryChangedRef = useRef(false);
    const markGeometryChanged = useCallback(() => {
      geometryChangedRef.current = true;
    }, []);
    const markManual = useCallback(() => {
      manualRef.current = true;
    }, []);
    const courseRef = useRef<THREE.Group>(null);
    const sceneRef = useRef<THREE.Group>(null);

    const scene = presentation ? "grid" : environment;
    const { field, offset } = placement;
    const shapes = useMemo(() => getViewerDesignShapes(design), [design]);
    const playback = useCameraPlayback(
      shapes,
      flyThrough,
      autoRotate,
      resetRevision,
      controller,
      active
    );
    useDesignTextureWarmup(shapes, assetResolver, design.appearances);
    const isMobile = useIsTouchDevice();
    const t = SCENE_3D_THEME[theme];
    const cx = field.width / 2;
    const cz = field.height / 2;
    const longest = Math.max(field.width, field.height);

    const maxDistance = Math.max(120, longest * 20);
    const [axisQuaternion, setAxisQuaternion] = useState<QuaternionState>([
      0, 0, 0, 1,
    ]);
    const screenshotFnRef = useRef<(() => string) | null>(null);
    const orbitControlsRef = useRef<OrbitControlsImpl | null>(null);

    useImperativeHandle(ref, () => ({
      screenshot: () => screenshotFnRef.current?.() ?? "",
    }));

    const handleScreenshotReady = useCallback((fn: () => string) => {
      screenshotFnRef.current = fn;
    }, []);

    const handleShapeSelect = useCallback(() => {}, []);

    const shapeNodes = useMemo(
      () =>
        shapes
          .filter((s) => showRaceLine || s.kind !== "polyline")
          .map((shape) => (
            <Suspense
              key={shape.id}
              fallback={<AwaitShape onReady={markGeometryChanged} />}
            >
              <MemoShape3D
                assetResolver={assetResolver}
                gateBackColor={gateBackColors?.[shape.id]}
                isSelected={false}
                onSelect={handleShapeSelect}
                shape={shape}
                theme={t}
              />
            </Suspense>
          )),
      [
        assetResolver,
        gateBackColors,
        handleShapeSelect,
        markGeometryChanged,
        showRaceLine,
        shapes,
        t,
      ]
    );

    return (
      <div
        className="relative h-full w-full"
        style={{
          background: presentation ? "transparent" : t.bg,
          overscrollBehaviorX: "none",
          overscrollBehaviorY: "none",
        }}
      >
        <Canvas
          className="viewer-orbit"
          onPointerMove={(event) => {
            if (event.buttons && !playback.locked) markManual();
          }}
          onWheelCapture={isMobile ? markManual : undefined}
          frameloop={active ? "always" : "never"}
          shadows="percentage"
          camera={{
            position: camera?.position ?? [cx - 14, 18, cz + 20],
            fov: 46,
            near: 0.1,
            far: 500,
          }}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            if (presentation) gl.setClearColor(0x000000, 0);
          }}
        >
          <ContextLossGuard onUnavailable={onUnavailable} />
          {scene === "grid" ? (
            <>
              {!presentation && (
                <>
                  <color attach="background" args={[t.skyHorizon]} />
                  <fog attach="fog" args={[t.fog, 80, 260]} />
                  <GradientSky
                    topColor={t.skyTop}
                    horizonColor={t.skyHorizon}
                  />
                </>
              )}
              <hemisphereLight
                color={t.hemisphereSky}
                groundColor={t.hemisphereGround}
                intensity={t.hemisphereIntensity}
              />
              <ambientLight intensity={t.ambientIntensity} />
              <directionalLight
                position={[cx + 12, 28, cz + 8]}
                color={t.dirColor}
                intensity={t.dirIntensity}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-bias={-0.0005}
                shadow-camera-left={-longest * 0.7}
                shadow-camera-right={longest * 0.7}
                shadow-camera-top={longest * 0.7}
                shadow-camera-bottom={-longest * 0.7}
                shadow-camera-near={1}
                shadow-camera-far={longest * 2 + 60}
              />
              <pointLight
                position={[cx - 10, 8, cz - 5]}
                intensity={0.18}
                color="#2dd4bf"
              />
              <pointLight
                position={[cx + 15, 6, cz + 12]}
                intensity={0.15}
                color="#60a5fa"
              />
            </>
          ) : (
            <Scenery
              field={field}
              mode={scene}
              quality={isMobile ? "low" : "full"}
              showGrid={showGrid}
              safetyNets={safetyNets}
            />
          )}
          <AssetErrorContext.Provider value={controller}>
            <group ref={sceneRef}>
              {scene === "grid" && (
                <TrackSurface3D
                  showGrid={showGrid}
                  field={field}
                  theme={t}
                  bounded={presentation}
                />
              )}
              {!presentation &&
                scene !== "alkmaar" &&
                field.ceilingHeight !== undefined && (
                  <CeilingOutline
                    width={field.width}
                    depth={field.height}
                    dark={theme === "dark"}
                    height={field.ceilingHeight}
                    unitSystem={unitSystem}
                  />
                )}
              <RaceLineCurtainVisible.Provider
                value={
                  (!autoCurtain || !playback.flying) && showRaceLineCurtain
                }
              >
                <group ref={courseRef} position={offset}>
                  <FlagMotion playing={active}>{shapeNodes}</FlagMotion>
                </group>
              </RaceLineCurtainVisible.Provider>

              {scene === "grid" && (
                <FieldWatermark
                  fw={field.width}
                  fh={field.height}
                  isDark={theme === "dark"}
                />
              )}
            </group>
          </AssetErrorContext.Provider>
          <PresentationOverview
            controller={controller}
            sceneRef={presentation ? sceneRef : courseRef}
            field={presentation ? undefined : field}
            scene={scene}
            home={presentation ? undefined : camera}
            locked={playback.locked}
            manualRef={manualRef}
            geometryChangedRef={geometryChangedRef}
            controlsRef={orbitControlsRef}
            revision={resetRevision}
            design={design}
          />

          <ScreenshotHelper onReady={handleScreenshotReady} />
          <WheelBridge
            key={scene + resetRevision + design.updatedAt}
            onMove={markManual}
            controlsRef={orbitControlsRef}
            enabled={!isMobile && !playback.locked}
            minDistance={camera?.minDistance ?? (presentation ? 0.1 : 8)}
            maxDistance={maxDistance}
          />
          <OrbitGroundConstraint controlsRef={orbitControlsRef} />
          {showGizmo && !playback.locked ? (
            <CameraAxisTracker onChange={setAxisQuaternion} />
          ) : null}
          {isMobile ? (
            <OrbitControls
              ref={orbitControlsRef}
              enabled={!playback.locked}
              makeDefault
              enableDamping
              dampingFactor={0.08}
              screenSpacePanning
              target={camera?.target ?? [cx, 0, cz]}
              maxPolarAngle={ORBIT_MAX_POLAR_ANGLE}
              minDistance={camera?.minDistance ?? (presentation ? 0.1 : 8)}
              maxDistance={maxDistance}
              mouseButtons={{
                LEFT: THREE.MOUSE.ROTATE,
                MIDDLE: THREE.MOUSE.DOLLY,
                RIGHT: THREE.MOUSE.PAN,
              }}
              touches={{
                ONE: THREE.TOUCH.ROTATE,
                TWO: THREE.TOUCH.DOLLY_PAN,
              }}
            />
          ) : (
            <OrbitControls
              ref={orbitControlsRef}
              enabled={!playback.locked}
              makeDefault
              enableDamping
              dampingFactor={0.08}
              enableZoom={false}
              screenSpacePanning
              target={camera?.target ?? [cx, 0, cz]}
              maxPolarAngle={ORBIT_MAX_POLAR_ANGLE}
              minDistance={camera?.minDistance ?? (presentation ? 0.1 : 8)}
              maxDistance={maxDistance}
              mouseButtons={{
                LEFT: THREE.MOUSE.ROTATE,
                MIDDLE: THREE.MOUSE.PAN,
                RIGHT: THREE.MOUSE.PAN,
              }}
            />
          )}
          <CameraPlayback
            playback={playback}
            controls={orbitControlsRef}
            offset={offset}
            center={[cx, cz]}
            extent={scene === "alkmaar" ? alkmaarViewSize : field}
            active={active}
          />
        </Canvas>
        {active && (
          <CameraButtons
            playback={playback}
            showCameraControls={showCameraControls}
            showFlightControls={!!flyThrough && showFlightControls}
          />
        )}

        <AxisGizmoOverlay
          axisQuaternion={axisQuaternion}
          showGizmo={showGizmo && !playback.locked}
        />
      </div>
    );
  }
);

export default TrackViewer3D;

function ContextLossGuard({ onUnavailable }: { onUnavailable(): void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onUnavailable]);
  return null;
}

// Removing a Suspense fallback signals a new mesh without traversing the
// entire framed course continuously while the camera is idle.
function AwaitShape({ onReady }: { onReady: () => void }) {
  useLayoutEffect(() => onReady, [onReady]);
  return null;
}

/** Refit when geometry finishes loading, the host resizes, or reset is requested. */
function PresentationOverview({
  controller,
  sceneRef,
  home,
  manualRef,
  geometryChangedRef,
  field,
  locked,
  scene,
  controlsRef,
  revision,
  design,
}: {
  controller?: Controller;
  field?: { width: number; height: number };
  home?: ViewerCamera3D;
  manualRef: { current: boolean };
  geometryChangedRef: { current: boolean };
  locked: boolean;
  scene: string;
  sceneRef: { current: THREE.Group | null };
  controlsRef: { current: OrbitControlsImpl | null };
  revision: string;
  design: TrackDesign;
}) {
  const { size } = useThree();
  const pendingPose = useRef<ViewerCameraPose | null>(null);
  const lastBounds = useRef("");
  const lastCheck = useRef(0);
  const activeCamera = useThree((state) => state.camera);
  useLayoutEffect(
    () =>
      controller?.bindPose({
        get() {
          const orbit = controlsRef.current;
          if (!orbit) return null;
          const target = locked
            ? activeCamera
                .getWorldDirection(new THREE.Vector3())
                .add(activeCamera.position)
            : orbit.target;
          return {
            position: activeCamera.position.toArray(),
            target: target.toArray(),
          };
        },
        set(pose) {
          pendingPose.current = {
            position: [...pose.position],
            target: [...pose.target],
          };
        },
      }),
    [controller, activeCamera, controlsRef, locked]
  );
  const pose = home && [...home.position, ...home.target].join(":");
  useLayoutEffect(() => {
    pendingPose.current = null;
    manualRef.current = false;
    lastBounds.current = "";
  }, [revision, design, scene, pose, manualRef, sceneRef]);
  useLayoutEffect(() => {
    if (!home && (!field || !manualRef.current)) lastBounds.current = "";
  }, [field, home, manualRef, size.width, size.height]);
  useFrame((state) => {
    const { camera } = state;
    const requested = pendingPose.current;
    if (requested && !locked && controlsRef.current) {
      const orbit = controlsRef.current;
      pendingPose.current = null;
      manualRef.current = true;
      const damping = orbit.enableDamping;
      orbit.enableDamping = false;
      orbit.reset();
      camera.position.set(...requested.position);
      orbit.target.set(...requested.target);
      orbit.update();
      orbit.enableDamping = damping;
      return;
    }
    if (locked || (field && manualRef.current) || (home && lastBounds.current))
      return;
    if (
      lastBounds.current &&
      (field
        ? !geometryChangedRef.current
        : state.clock.elapsedTime - lastCheck.current < 0.25)
    )
      return;
    lastCheck.current = state.clock.elapsedTime;
    if (
      !sceneRef.current ||
      !controlsRef.current ||
      !(camera instanceof THREE.PerspectiveCamera)
    )
      return;
    geometryChangedRef.current = false;
    const bounds = home ? null : getPresentationBounds(sceneRef.current, field);
    if (bounds?.isEmpty()) return;
    const key = bounds
      ? [...bounds.min.toArray(), ...bounds.max.toArray()].join(":")
      : "custom";
    if (key === lastBounds.current) return;
    lastBounds.current = key;
    const controls = controlsRef.current;
    // Consume residual orbit deltas so reset is independent of prior gestures.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.reset();
    if (home) {
      controls.target.set(...home.target);
      camera.position.set(...home.position);
      camera.near = 0.1;
      camera.far = 500;
    } else if (bounds) {
      controls.target.copy(fitPresentationCamera(camera, bounds));
      camera.far = Math.max(camera.far, controls.maxDistance * 2);
    }
    camera.updateProjectionMatrix();
    controls.update();
    controls.saveState();
    controls.enableDamping = damping;
  });
  return null;
}
