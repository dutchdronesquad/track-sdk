"use client";

import type { Controller, ViewerLayers } from "./controller";
import { ViewerToolbar } from "./components/ViewerToolbar";
import { AppearanceProvider } from "./appearance/context";
import { getScenePlacement } from "./viewer-3d/scene-placement";
import {
  useMemo,
  useRef,
  lazy,
  Suspense,
  useLayoutEffect,
  useEffect,
  useState,
} from "react";
import { useEmbedInteraction } from "./useEmbedInteraction";
import { useWebglSupport } from "./capabilities/useWebglSupport";
import { Viewer3DBoundary } from "./capabilities/Viewer3DBoundary";
import { TooltipProvider } from "./components/AppTooltip";
import { ViewerContainerContext } from "./components/viewer-container";
import TrackViewer2D, {
  type TrackViewer2DHandle,
} from "./viewer-2d/TrackViewer2D";
import { RaceLabels } from "./i18n/race-labels";
import { mergeViewerLabels, DEFAULT_VIEWER_LABELS } from "./i18n/labels";
import { viewerScenes, type TrackDrawViewerOptions } from "./viewer-options";

const TrackViewer3D = lazy(() => import("./viewer-3d/TrackViewer3D"));

export function TrackViewer({
  controller,
  design,
  presentation = "framed",
  controls,
  resetRevision = 0,
  showResetControl = presentation === "transparent",
  view = "2d",
  showViewControls = presentation !== "transparent",
  onViewStateChange,
  scenes,
  assetsBaseUrl,
  assetResolver,
  scene3D = "auto",
  showScenePicker = false,

  showSafetyNets,
  camera3D,
  flight: flyThrough,
  camera,
  layers,
  showFlightControls,
  showCameraControls,
  interaction,
  show3DAxes = false,
  gateBackColors,
  unitSystem,
  theme: requestedTheme = "light",
  labels,
  forceWebglUnsupported = false,
}: Omit<TrackDrawViewerOptions, "layers"> & {
  layers: Readonly<ViewerLayers>;
  showCameraControls: boolean;
  showFlightControls: boolean;
  resetRevision?: number;
  controller: Controller;
}) {
  const transparent = presentation === "transparent";
  const plan = useRef<TrackViewer2DHandle>(null);
  useLayoutEffect(
    () =>
      controller.bindPlan(() => {
        if (!plan.current) return false;
        plan.current.fitToWindow();
        return true;
      }),
    [controller]
  );
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (requestedTheme !== "auto") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setDark(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [requestedTheme]);
  const theme =
    requestedTheme === "auto" ? (dark ? "dark" : "light") : requestedTheme;
  const webgl = useWebglSupport(forceWebglUnsupported);
  const [failed3D, setFailed3D] = useState(false);

  const [has3DLoaded, setHas3DLoaded] = useState(view === "3d");
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const { mode, hint, onWheelCapture } = useEmbedInteraction(
    container,
    interaction
  );
  const available3D = webgl === "supported" && !failed3D;
  const active3D = available3D && view === "3d";
  const scene = scene3D === "auto" ? (design.field.venue ?? "grid") : scene3D;
  const placement = useMemo(
    () => getScenePlacement(design, transparent ? "grid" : scene),
    [design, transparent, scene]
  );
  const handle3DFailure = () => {
    controller.error("webgl-lost", "The 3D renderer is unavailable.");
    setFailed3D(true);
  };
  if (view === "3d" && !has3DLoaded) {
    setHas3DLoaded(true);
  }
  useLayoutEffect(() => {
    controller.update({
      view: active3D ? "3d" : "2d",
      available3D,
      scene: scene3D,
      layers,
      sceneFit: placement.tooLarge ? "too-large" : "fits",
    });
    if (!available3D) controller.clear();
  }, [controller, active3D, available3D, scene3D, layers, placement]);
  useEffect(() => {
    if (webgl === "pending") return;
    onViewStateChange?.({ view: active3D ? "3d" : "2d", available3D });
  }, [active3D, available3D, onViewStateChange, webgl]);

  return (
    <div
      ref={setContainer}
      className="trackdraw-viewer"
      data-interaction={mode}
      data-theme={theme}
      data-presentation={presentation}
      style={{
        background: transparent ? "transparent" : undefined,
        position: "relative",
        height: "100%",
        width: "100%",
        isolation: "isolate",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <AppearanceProvider appearances={design.appearances}>
        <ViewerContainerContext.Provider value={container}>
          <RaceLabels.Provider
            value={mergeViewerLabels({ canvasOverlay: labels }).canvasOverlay}
          >
            <TooltipProvider>
              <ViewerToolbar
                api={controller.api}
                container={container}
                camera={showCameraControls}
                view={showViewControls}
                reset={showResetControl}
                flight={showFlightControls}
                fullscreen={
                  Array.isArray(controls) && controls.includes("fullscreen")
                }
                scenes={
                  showScenePicker && !transparent
                    ? [...new Set(scenes ?? viewerScenes)]
                    : undefined
                }
              />
              <div
                onWheelCapture={onWheelCapture}
                data-viewer-canvas
                style={{ position: "relative", flex: "1 1 0%", minHeight: 0 }}
              >
                <div
                  style={{ visibility: active3D ? "hidden" : "visible" }}
                  className="absolute inset-0"
                >
                  <TrackViewer2D
                    ref={plan}
                    interaction={mode}
                    design={design}
                    unitSystem={unitSystem}
                    theme={theme}
                    labels={labels}
                    showRaceLine={layers.raceLine}
                    showGrid={layers.grid}
                    showObstacleNumbers={layers.obstacleNumbers}
                  />
                </div>
                {available3D && (has3DLoaded || view === "3d") ? (
                  <div
                    style={{ visibility: active3D ? "visible" : "hidden" }}
                    className="absolute inset-0"
                  >
                    <Viewer3DBoundary onUnavailable={handle3DFailure}>
                      <Suspense
                        fallback={
                          <div role="status">
                            {labels?.loading3D ??
                              DEFAULT_VIEWER_LABELS.canvasOverlay.loading3D}
                          </div>
                        }
                      >
                        <TrackViewer3D
                          placement={placement}
                          controller={controller}
                          showRaceLineCurtain={layers.curtain !== false}
                          unitSystem={unitSystem}
                          environment={scene}
                          showGrid={layers.grid}
                          showRaceLine={layers.raceLine}
                          autoCurtain={layers.curtain === "auto"}

                          safetyNets={showSafetyNets}
                          presentation={transparent}
                          resetRevision={String(resetRevision)}
                          design={design}
                          theme={theme}
                          assetsBaseUrl={assetsBaseUrl}
                          assetResolver={assetResolver}
                          camera={camera3D}
                          flyThrough={transparent ? undefined : flyThrough}
                          autoRotate={camera?.rotate}

                          showGizmo={show3DAxes}
                          gateBackColors={gateBackColors}
                          active={active3D}
                          onUnavailable={handle3DFailure}
                        />
                      </Suspense>
                    </Viewer3DBoundary>
                  </div>
                ) : null}
                {hint && (
                  <div role="status" className="viewer-wheel-hint">
                    {labels?.wheelHint ??
                      DEFAULT_VIEWER_LABELS.canvasOverlay.wheelHint}
                  </div>
                )}
                {transparent &&
                view === "3d" &&
                webgl !== "pending" &&
                !available3D ? (
                  <div
                    role="status"
                    className="bg-card absolute top-2 left-2 z-30 p-2 text-sm"
                  >
                    {labels?.unavailable3D ??
                      DEFAULT_VIEWER_LABELS.canvasOverlay.unavailable3D}
                  </div>
                ) : null}
              </div>
            </TooltipProvider>
          </RaceLabels.Provider>
        </ViewerContainerContext.Provider>
      </AppearanceProvider>
    </div>
  );
}
