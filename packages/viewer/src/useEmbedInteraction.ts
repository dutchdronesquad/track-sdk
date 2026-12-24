import { useEffect, useRef, useState, type WheelEvent } from "react";
import type { TrackDrawViewerOptions } from "./viewer-options";

function onCourse(target: EventTarget | null) {
  return (
    target instanceof Element && target.closest("canvas, .konvajs-content")
  );
}

export function useEmbedInteraction(
  container: HTMLElement | null,
  interaction: TrackDrawViewerOptions["interaction"] = "page"
) {
  const [fullscreen, setFullscreen] = useState(false);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mode = fullscreen && interaction === "page" ? "full" : interaction;

  useEffect(() => {
    if (!container) return;
    const doc = container.ownerDocument;
    const sync = () =>
      setFullscreen(!!doc.fullscreenElement?.contains(container));
    sync();
    doc.addEventListener("fullscreenchange", sync);
    return () => doc.removeEventListener("fullscreenchange", sync);
  }, [container]);

  useEffect(() => {
    if (!container || mode !== "page") return;
    // Browsers send a few moves before pan-y takes over. Keep these out
    // of both OrbitControls (pointer events) and Konva (touch events).
    let start: Touch | undefined;
    function begin(event: TouchEvent) {
      if (!onCourse(event.target)) return;
      start = event.touches.length === 1 ? event.touches[0] : undefined;
      if (!start && event.cancelable) event.preventDefault();
    }
    function end() {
      start = undefined;
    }
    function move(event: PointerEvent | TouchEvent) {
      if (!start || !onCourse(event.target)) return;
      const point = "touches" in event ? event.touches[0] : event;
      if (!point || ("pointerType" in point && point.pointerType !== "touch"))
        return;
      const dx = Math.abs(point.clientX - start.clientX);
      const dy = Math.abs(point.clientY - start.clientY);
      if (dx <= dy || dx < 4) event.stopPropagation();
      else start = undefined;
    }
    container.addEventListener("touchstart", begin, {
      passive: false,
      capture: true,
    });
    container.addEventListener("touchmove", move, {
      passive: true,
      capture: true,
    });
    container.addEventListener("touchend", end, true);
    container.addEventListener("touchcancel", end, true);
    container.addEventListener("pointermove", move, true);
    return () => {
      container.removeEventListener("touchstart", begin, true);
      container.removeEventListener("touchmove", move, true);
      container.removeEventListener("touchend", end, true);
      container.removeEventListener("touchcancel", end, true);
      container.removeEventListener("pointermove", move, true);
      clearTimeout(timer.current);
      setHint(false);
    };
  }, [container, mode]);

  function onWheelCapture(event: WheelEvent) {
    if (mode !== "page" || event.ctrlKey || event.metaKey) return;
    if (!onCourse(event.target)) return;
    // Stop only the canvas handlers. The browser still scrolls the page.
    event.stopPropagation();
    setHint(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHint(false), 1500);
  }
  return { mode, onWheelCapture, hint };
}
