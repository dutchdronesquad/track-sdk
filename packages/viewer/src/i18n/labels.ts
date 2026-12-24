/**
 * Replaces next-intl in the extracted viewer: a plain, overridable string
 * table instead of a framework-coupled translation hook.
 */
import type { ViewerScene } from "../viewer-options";
export interface TrackViewerLabels {
  canvasOverlay: {
    view?: string;
    view2D?: string;
    view3D?: string;
    moreOptions?: string;
    fitTrack?: string;
    fullscreen?: string;
    exitFullscreen?: string;
    flightTime?: (elapsed: number, duration: number) => string;
    topView?: string;
    rotate?: string;
    flyThrough?: string;
    flightPosition?: string;
    pauseFlight?: string;
    resumeFlight?: string;
    stopFlight?: string;
    scenePicker?: string;
    scenes?: Partial<Record<ViewerScene, string>>;
    raceLineStart?: string;
    raceLineStartFinish?: string;
    grid: (gridLabel: string) => string;
    viewerPanZoom: string;
    fitToWindow: string;
    resetOverview?: string;
    wheelHint?: string;
    loading3D?: string;
    unavailable3D?: string;
  };
}

export const DEFAULT_VIEWER_LABELS: TrackViewerLabels = {
  canvasOverlay: {
    view: "View",
    view2D: "2D",
    view3D: "3D",
    moreOptions: "More options",
    fitTrack: "Fit track",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit fullscreen",
    topView: "View from above",
    rotate: "Rotate slowly",
    flyThrough: "Fly",
    flightPosition: "Flight position",
    pauseFlight: "Pause",
    resumeFlight: "Resume",
    stopFlight: "Stop flight",
    scenePicker: "3D scene",
    scenes: {
      auto: "Auto",
      grid: "Grid",
      daylight: "Daylight",
      hall: "Sports hall",
      alkmaar: "Sportpaleis Alkmaar",
    },
    raceLineStart: "Start",
    raceLineStartFinish: "Start/finish",
    grid: (gridLabel) => `Grid ${gridLabel}`,
    viewerPanZoom: "Drag to pan, wheel to zoom",
    fitToWindow: "Fit to window",
    resetOverview: "Reset overview",
    wheelHint: "Hold Ctrl or ⌘ and scroll to zoom",
    loading3D: "Loading 3D track…",
    unavailable3D: "3D is unavailable. Showing the 2D track instead.",
  },
};

export function mergeViewerLabels(
  overrides?: Partial<{
    canvasOverlay: Partial<TrackViewerLabels["canvasOverlay"]>;
  }>
): TrackViewerLabels {
  if (!overrides) return DEFAULT_VIEWER_LABELS;
  return {
    canvasOverlay: {
      ...DEFAULT_VIEWER_LABELS.canvasOverlay,
      ...overrides.canvasOverlay,
    },
  };
}
