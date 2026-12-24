import { createController, type ViewerControls } from "./controller";
import { createRenderer, type Renderer } from "./renderer";
import type { TrackDrawViewerOptions } from "./viewer-options";
export type {
  ViewerControls,
  ViewerState,
  ViewerEvent,
  ViewerEvents,
  ViewerCameraPose,
  ViewerLayers,
  CameraMode,
} from "./controller";
export type TrackDrawViewerHandle = Renderer & ViewerControls;

export function createTrackDrawViewer(
  container: HTMLElement,
  options: TrackDrawViewerOptions
): TrackDrawViewerHandle {
  const controller = createController(() => renderer.resetOverview());
  const renderer = createRenderer(container, options, controller);
  return {
    ...renderer,
    ...controller.api,
    destroy() {
      controller.destroy();
      renderer.destroy();
    },
  };
}
