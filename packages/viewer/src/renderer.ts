import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TrackViewer } from "./TrackViewer";
import type { TrackDrawViewerOptions, ViewerScene } from "./viewer-options";

import type { Controller } from "./controller";
export interface Renderer {
  /** Re-renders with new options (e.g. after refreshing a snapshot). */
  update(options: TrackDrawViewerOptions): void;
  /** Restore the canonical fitted overview in transparent presentation. */
  resetOverview(): void;
  /** Unmounts and releases the React root. */
  destroy(): void;
}

/**
 * Mount a read-only viewer in a host-owned container. The published build
 * includes its own rendering runtime and needs no React installation.
 */
export function createRenderer(
  container: HTMLElement,
  options: TrackDrawViewerOptions,
  controller: Controller
): Renderer {
  const root: Root = createRoot(container);
  let current = options;
  let destroyed = false;
  let resetRevision = 0;
  const onSceneChange = (scene3D: ViewerScene) => {
    current = { ...current, scene3D };
    render();
    current.onSceneChange?.(scene3D);
  };
  const render = () =>
    root.render(
      createElement(TrackViewer, {
        ...current,
        controller,
        resetRevision,
        onSceneChange,
      })
    );
  render();

  return {
    update(next) {
      if (destroyed) return;
      current = next;
      render();
    },
    resetOverview() {
      if (destroyed) return;
      resetRevision++;
      render();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      root.unmount();
      controller.clear();
    },
  };
}
