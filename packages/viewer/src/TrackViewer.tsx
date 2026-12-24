"use client";

import type { Controller } from "./controller";
import { ViewerIcon } from "./components/ViewerIcon";
import { AppearanceProvider } from "./appearance/context";
import { lazy, Suspense, useLayoutEffect, useEffect, useState } from "react";
import { useEmbedInteraction } from "./useEmbedInteraction";
import { useWebglSupport } from "./capabilities/useWebglSupport";
import { Viewer3DBoundary } from "./capabilities/Viewer3DBoundary";
import { TooltipProvider } from "./components/AppTooltip";
import { ViewerContainerContext } from "./components/viewer-container";
import TrackViewer2D from "./viewer-2d/TrackViewer2D";
import { RaceLabels } from "./i18n/race-labels";
import { mergeViewerLabels, DEFAULT_VIEWER_LABELS } from "./i18n/labels";
import { viewerScenes, type TrackDrawViewerOptions } from "./viewer-options";

const TrackViewer3D = lazy(() => import("./viewer-3d/TrackViewer3D"));

export function TrackViewer({
  controller,
  design,
  presentation = "framed",
  initialView = presentation === "transparent" ? "3d" : "2d",
  resetRevision = 0,
  showResetControl = presentation === "transparent",
  view: controlledView,
  showViewControls = presentation !== "transparent",
  onViewStateChange,
  onViewChange,
  assetsBaseUrl,
  assetResolver,
  scene3D = "auto",
  showScenePicker = false,
  onSceneChange,
  showGrid3D,
  showSafetyNets,
  showRaceLineCurtain,
  camera3D,
  flyThrough,
  autoRotate,
  showCameraControls,
  interaction,
  show3DAxes = false,
  gateBackColors,
  unitSystem,
  theme = "light",
  labels,
  showObstacleNumbers,
  forceWebglUnsupported = false,
}: TrackDrawViewerOptions & {
  resetRevision?: number;
  controller?: Controller;
}) {
  const transparent = presentation === "transparent";
  const [localReset, setLocalReset] = useState(0);
  const webgl = useWebglSupport(forceWebglUnsupported);
  const [failed3D, setFailed3D] = useState(false);
  const [internalView, setView] = useState(initialView);
  const view = controlledView ?? internalView;
  const [has3DLoaded, setHas3DLoaded] = useState(initialView === "3d");
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const { mode, hint, onWheelCapture } = useEmbedInteraction(
    container,
    interaction
  );
  const available3D = webgl === "supported" && !failed3D;
  const active3D = available3D && view === "3d";
  const cameraUI =
    !transparent &&
    !!(showCameraControls || (flyThrough && flyThrough.showControls !== false));
  const picker = showScenePicker && active3D && !transparent;
  const scene = scene3D === "auto" ? (design.field.venue ?? "grid") : scene3D;
  const handle3DFailure = () => setFailed3D(true);
  if (view === "3d" && !has3DLoaded) {
    setHas3DLoaded(true);
  }
  useLayoutEffect(() => {
    controller?.update({
      view: active3D ? "3d" : "2d",
      available3D,
      scene: scene3D,
    });
    if (!available3D) controller?.clear();
  }, [controller, active3D, available3D, scene3D]);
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
      data-camera-ui={cameraUI || undefined}
      data-floating={
        (cameraUI && active3D && (showViewControls || picker)) || undefined
      }
      data-scene-picker={(cameraUI && picker) || undefined}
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
              {(showViewControls && available3D) || picker ? (
                <div
                  data-viewer-toolbar
                  role="group"
                  aria-label="View"
                  className="border-border bg-card flex shrink-0 flex-wrap items-center gap-1 border-b p-2"
                >
                  {showViewControls && (
                    <div className="viewer-views">
                      {(["2d", "3d"] as const).map((next) => (
                        <button
                          key={next}
                          type="button"
                          aria-pressed={(active3D ? "3d" : "2d") === next}
                          onClick={() => {
                            setView(next);
                            onViewChange?.(next);
                            if (next === "3d") setHas3DLoaded(true);
                          }}
                          className="border-border text-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-primary min-h-11 min-w-12 rounded-md border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {next.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  )}
                  {picker && (
                    <div className={cameraUI ? "viewer-scene" : "contents"}>
                      {cameraUI && <ViewerIcon name="scene" />}
                      <select
                        aria-label={
                          labels?.scenePicker ??
                          DEFAULT_VIEWER_LABELS.canvasOverlay.scenePicker
                        }
                        value={scene3D}
                        className="border-border bg-card text-foreground focus-visible:outline-primary ml-auto min-h-11 max-w-full min-w-0 rounded-md border px-2 text-sm font-medium focus-visible:outline-2"
                        onChange={(event) => {
                          const next = viewerScenes.find(
                            (value) => value === event.currentTarget.value
                          );
                          if (next) onSceneChange?.(next);
                        }}
                      >
                        {viewerScenes.map((value) => (
                          <option key={value} value={value}>
                            {labels?.scenes?.[value] ??
                              DEFAULT_VIEWER_LABELS.canvasOverlay.scenes?.[
                                value
                              ]}
                          </option>
                        ))}
                      </select>
                      {cameraUI && <ViewerIcon name="down" />}
                    </div>
                  )}
                </div>
              ) : null}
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
                    interaction={mode}
                    design={design}
                    unitSystem={unitSystem}
                    theme={theme}
                    labels={labels}
                    showObstacleNumbers={showObstacleNumbers}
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
                          controller={controller}
                          showRaceLineCurtain={
                            showRaceLineCurtain ?? !transparent
                          }
                          unitSystem={unitSystem}
                          environment={scene}
                          showGrid={showGrid3D}
                          safetyNets={showSafetyNets}
                          presentation={transparent}
                          resetRevision={`${resetRevision}:${localReset}`}
                          design={design}
                          theme={theme}
                          assetsBaseUrl={assetsBaseUrl}
                          assetResolver={assetResolver}
                          camera={camera3D}
                          flyThrough={transparent ? undefined : flyThrough}
                          autoRotate={autoRotate}
                          showCameraControls={
                            !transparent && showCameraControls
                          }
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
                {showResetControl && active3D ? (
                  <button
                    type="button"
                    data-viewer-reset=""
                    onClick={() => setLocalReset((value) => value + 1)}
                    className={`border-border bg-card text-foreground focus-visible:outline-primary absolute ${!transparent && (flyThrough || showCameraControls) ? "top-2 left-2" : "right-2 bottom-2"} min-h-11 rounded-md border px-3 py-2 focus-visible:outline-2`}
                  >
                    {labels?.resetOverview ??
                      DEFAULT_VIEWER_LABELS.canvasOverlay.resetOverview}
                  </button>
                ) : null}
              </div>
            </TooltipProvider>
          </RaceLabels.Provider>
        </ViewerContainerContext.Provider>
      </AppearanceProvider>
    </div>
  );
}
