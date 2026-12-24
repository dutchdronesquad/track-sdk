import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TrackViewer } from "./TrackViewer";
import type { TrackDrawViewerOptions } from "./viewer-options";

import type { Controller } from "./controller";
export interface Renderer {
  /** Re-renders with new options (e.g. after refreshing a snapshot). */
  update(options: TrackDrawViewerOptions): void;
  /** Restore the configured camera or fitted 3D overview. */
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
  let destroyed = false;
  let resetRevision = 0;
  const render = () =>
    root.render(
      createElement(TrackViewer, {
        ...controller.display.props(),
        controller,
        resetRevision,
      })
    );
  controller.display.configure(options, render);
  render();

  return {
    update(next) {
      if (destroyed) return;
      controller.display.configure(next, render);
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
      controller.display.detach();
      root.unmount();
      controller.clear();
    },
  };
}
