import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import type { ViewerControls } from "../controller";
import { viewerScenes, type ViewerScene } from "../viewer-options";
import { RaceLabels } from "../i18n/race-labels";
import { DEFAULT_VIEWER_LABELS } from "../i18n/labels";
import { ViewerIcon } from "./ViewerIcon";

function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

function useFlightVisibility(container: HTMLElement | null, playing: boolean) {
  const [hidden, hide] = useState(false);
  const keyboard = useRef(false);
  useEffect(() => {
    if (!container) return;
    let timer: ReturnType<typeof setTimeout>;
    function wake() {
      hide(false);
      clearTimeout(timer);
      if (playing)
        timer = setTimeout(() => {
          if (
            !keyboard.current ||
            !container?.contains(container.ownerDocument.activeElement)
          )
            hide(true);
        }, 3000);
    }
    function pointer() {
      keyboard.current = false;
      wake();
    }
    function key() {
      keyboard.current = true;
      wake();
    }
    function focus(event: FocusEvent) {
      if (
        // Focus moves to Pause programmatically before the playing effect starts.
        // Chrome may still match :focus-visible after a mouse click.
        playing &&
        event.target instanceof Element &&
        event.target.matches(":focus-visible")
      )
        keyboard.current = true;
      wake();
    }
    container.addEventListener("pointerdown", pointer);
    container.addEventListener("pointermove", wake);
    container.addEventListener("keydown", key);
    container.addEventListener("focusin", focus);
    container.addEventListener("focusout", wake);
    wake();
    return () => {
      clearTimeout(timer);
      container.removeEventListener("pointerdown", pointer);
      container.removeEventListener("pointermove", wake);
      container.removeEventListener("keydown", key);
      container.removeEventListener("focusin", focus);
      container.removeEventListener("focusout", wake);
    };
  }, [container, playing]);
  return playing && hidden;
}

type Props = {
  api: ViewerControls;
  container: HTMLElement | null;
  view: boolean;
  flight: boolean;
  camera: boolean;
  reset: boolean;
  scenes?: ViewerScene[];
  fullscreen: boolean;
};

export function ViewerToolbar({
  api,
  container,
  view,
  flight,
  camera,
  reset,
  scenes,
  fullscreen,
}: Props) {
  const labels = useContext(RaceLabels);
  const subscribe = useCallback(
    (notify: () => void) => api.on("statechange", notify),
    [api]
  );
  const state = useSyncExternalStore(subscribe, api.getState);
  const playing = state.cameraMode === "flight";
  const transport =
    flight && state.cameraReady && (playing || state.cameraMode === "paused");
  const canFly = flight && state.flightAvailable && state.cameraReady;
  const showView = view && state.available3D;
  const showReset = reset && state.view === "3d";
  const fullscreenEnabled =
    fullscreen &&
    !!container?.requestFullscreen &&
    container.ownerDocument.fullscreenEnabled;
  const [expanded, expand] = useState(false);
  const [full, setFull] = useState(false);
  const menu = !!(camera || scenes?.length || fullscreenEnabled);
  if (transport && expanded) expand(false);
  const open = menu && expanded && !transport;
  const panelId = useId();
  const bar = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const fly = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const hidden = useFlightVisibility(container, transport && playing);
  const played = state.durationSeconds
    ? (100 * state.timeSeconds) / state.durationSeconds
    : 0;
  const time = clock(state.timeSeconds);
  const duration = clock(state.durationSeconds);

  useLayoutEffect(() => {
    // Do not steal focus on autoplay or when the host starts a flight.
    if (transport) {
      if (restore.current) play.current?.focus({ preventScroll: true });
    } else if (restore.current) {
      restore.current = false;
      (
        fly.current ??
        more.current ??
        bar.current?.querySelector("button")
      )?.focus({ preventScroll: true });
    }
  }, [transport]);

  useEffect(() => {
    if (!container) return;
    const doc = container.ownerDocument;
    const sync = () => setFull(doc.fullscreenElement === container);
    sync();
    doc.addEventListener("fullscreenchange", sync);
    return () => doc.removeEventListener("fullscreenchange", sync);
  }, [container]);

  function closeMenu() {
    expand(false);
    more.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!container || (!open && !transport)) return;
    const doc = container.ownerDocument;
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      if (open) closeMenu();
      else if (transport) api.flight.stop();
    }
    function outside(event: Event) {
      if (event.target instanceof Node && !bar.current?.contains(event.target))
        expand(false);
    }
    container.addEventListener("keydown", escape);
    if (open) {
      doc.addEventListener("pointerdown", outside);
      doc.addEventListener("focusin", outside);
    }
    return () => {
      container.removeEventListener("keydown", escape);
      doc.removeEventListener("pointerdown", outside);
      doc.removeEventListener("focusin", outside);
    };
  }, [container, open, transport, api]);

  if (!transport && !canFly && !showView && !menu && !showReset) return null;
  return (
    <>
      <div
        ref={bar}
        data-viewer-toolbar=""
        onFocusCapture={() => {
          if (transport) restore.current = true;
        }}
        data-flight={transport || undefined}
        data-idle={hidden || undefined}
        role="group"
        aria-label={labels.view}
        style={{ "--played": played + "%" } as CSSProperties}
      >
        {transport ? (
          <>
            <button
              key="play"
              ref={play}
              type="button"
              aria-label={playing ? labels.pauseFlight : labels.resumeFlight}
              onClick={() => (playing ? api.flight.pause() : api.flight.play())}
            >
              <ViewerIcon name={playing ? "pause" : "play"} />
            </button>
            <span className="viewer-clock">
              {time}
              <span className="viewer-duration"> / {duration}</span>
            </span>
            <input
              type="range"
              min={0}
              max={state.durationSeconds}
              step="any"
              value={state.timeSeconds}
              aria-label={labels.flightPosition}
              aria-valuetext={
                labels.flightTime?.(state.timeSeconds, state.durationSeconds) ??
                time + " / " + duration
              }
              onChange={(event) =>
                api.flight.seek(event.currentTarget.valueAsNumber)
              }
              onKeyDown={(event) => {
                const direction =
                  event.key === "ArrowRight" || event.key === "ArrowUp"
                    ? 1
                    : event.key === "ArrowLeft" || event.key === "ArrowDown"
                      ? -1
                      : 0;
                if (direction) {
                  event.preventDefault();
                  api.flight.seek(
                    Math.min(
                      state.durationSeconds,
                      Math.max(0, state.timeSeconds + direction * 0.5)
                    )
                  );
                }
              }}
            />
            <button
              type="button"
              aria-label={labels.stopFlight}
              onClick={api.flight.stop}
            >
              <ViewerIcon name="close" />
            </button>
          </>
        ) : (
          <>
            {canFly && (
              <button
                type="button"
                ref={fly}
                className="viewer-fly"
                onClick={() => {
                  restore.current = api.flight.play();
                }}
              >
                <ViewerIcon name="play" />
                <span>{labels.flyThrough}</span>
              </button>
            )}
            {showView && (
              <div className="viewer-views">
                {(["2d", "3d"] as const).map((v) => (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={state.view === v}
                    onClick={() => api.setView(v)}
                  >
                    {v === "2d" ? labels.view2D : labels.view3D}
                  </button>
                ))}
              </div>
            )}
            {showReset && !menu && (
              <button
                type="button"
                data-viewer-reset=""
                onClick={api.camera.fit}
              >
                {labels.resetOverview}
              </button>
            )}
            {menu && (
              <>
                <button
                  type="button"
                  ref={more}
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={labels.moreOptions}
                  onClick={() => expand(!open)}
                >
                  <ViewerIcon name="more" />
                </button>
                <div
                  id={panelId}
                  className="viewer-options"
                  hidden={!open}
                  role="group"
                  aria-label={labels.moreOptions}
                >
                  {(camera || showReset) && (
                    <button
                      type="button"
                      onClick={() => {
                        api.camera.fit();
                        closeMenu();
                      }}
                    >
                      <ViewerIcon name="fit" />
                      {labels.fitTrack}
                    </button>
                  )}
                  {camera && (
                    <>
                      <button
                        type="button"
                        disabled={!state.cameraReady}
                        aria-pressed={state.cameraMode === "top"}
                        onClick={() => {
                          api.camera.top();
                          closeMenu();
                        }}
                      >
                        <ViewerIcon name="top" />
                        {labels.topView}
                      </button>
                      <button
                        type="button"
                        disabled={!state.cameraReady}
                        aria-pressed={state.cameraMode === "rotate"}
                        onClick={() => {
                          api.camera.rotate(state.cameraMode !== "rotate");
                          closeMenu();
                        }}
                      >
                        <ViewerIcon name="rotate" />
                        {labels.rotate}
                      </button>
                    </>
                  )}
                  {!!scenes?.length && (
                    <label>
                      <ViewerIcon name="scene" />
                      <select
                        aria-label={labels.scenePicker}
                        disabled={!state.cameraReady}
                        value={scenes.includes(state.scene) ? state.scene : ""}
                        onChange={(event) => {
                          const chosen = viewerScenes.find(
                            (s) => s === event.currentTarget.value
                          );
                          if (chosen) api.setScene(chosen);
                        }}
                      >
                        {!scenes.includes(state.scene) && (
                          <option disabled hidden value="">
                            {labels.scenePicker}
                          </option>
                        )}
                        {scenes.map((scene) => (
                          <option key={scene} value={scene}>
                            {labels.scenes?.[scene] ??
                              DEFAULT_VIEWER_LABELS.canvasOverlay.scenes?.[
                                scene
                              ]}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {fullscreenEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        const request = full
                          ? container.ownerDocument.exitFullscreen()
                          : container.requestFullscreen();
                        void request.catch(() => more.current?.focus());
                      }}
                    >
                      <ViewerIcon name="fullscreen" />
                      {full ? labels.exitFullscreen : labels.fullscreen}
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
      {hidden && (
        <div
          className="viewer-progress"
          aria-hidden="true"
          style={{ width: played + "%" }}
        />
      )}
    </>
  );
}
