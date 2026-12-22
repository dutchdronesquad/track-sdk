import type { ViewerScene, ViewerViewState } from "./viewer-options";

export type CameraMode = "orbit" | "rotate" | "top" | "flight" | "paused";
export type ViewerState = Readonly<
  ViewerViewState & {
    scene: ViewerScene;
    cameraReady: boolean;
    cameraMode: CameraMode;
    flightAvailable: boolean;
    progress: number;
    durationSeconds: number;
  }
>;
export type ViewerEvent =
  | "statechange"
  | "viewchange"
  | "scenechange"
  | "camerachange"
  | "flightstart"
  | "flightpause"
  | "flightresume"
  | "flightprogress"
  | "flightstop"
  | "flightend";
export interface ViewerControls {
  getState(): ViewerState;
  on(event: ViewerEvent, listener: (state: ViewerState) => void): () => void;
  readonly camera: {
    reset(): boolean;
    setView(view: "top" | "orbit"): boolean;
    startRotation(): boolean;
    stopRotation(): boolean;
  };
  readonly flight: {
    play(): boolean;
    pause(): boolean;
    resume(): boolean;
    stop(): boolean;
    seek(progress: number): boolean;
  };
}
type Handler = (mode: CameraMode, seek?: number) => void;
const idle = {
  cameraReady: false,
  cameraMode: "orbit" as const,
  flightAvailable: false,
  progress: 0,
  durationSeconds: 0,
};
const flying = (mode: CameraMode) => mode === "flight" || mode === "paused";

export function createController(reset: () => void) {
  let state: ViewerState = Object.freeze({
    ...idle,
    view: "2d",
    available3D: false,
    scene: "auto",
  });
  let previous = state;
  let handler: Handler | undefined;
  let disposed = false,
    scheduled = false,
    ended = false;
  const listeners = new Map<ViewerEvent, Set<(state: ViewerState) => void>>();
  // Combine child playback and parent view effects from the same commit.
  function notify() {
    scheduled = false;
    if (disposed) return;
    const before = previous,
      next = state;
    previous = next;
    const finished = ended;
    if (!flying(next.cameraMode)) ended = false;
    const emit = (event: ViewerEvent) => {
      listeners.get(event)?.forEach((fn) => {
        try {
          fn(next);
        } catch (error) {
          globalThis.reportError?.(error);
        }
      });
    };
    if (before.view !== next.view || before.available3D !== next.available3D)
      emit("viewchange");
    if (before.scene !== next.scene) emit("scenechange");
    const a = before.cameraMode,
      b = next.cameraMode;
    if (a !== b) {
      emit("camerachange");
      if (flying(a) && !flying(b)) emit(finished ? "flightend" : "flightstop");
      if (!flying(a) && flying(b)) emit("flightstart");
      if (b === "paused") emit("flightpause");
      if (a === "paused" && b === "flight") emit("flightresume");
    }
    if (next.progress !== before.progress && flying(b)) emit("flightprogress");
    emit("statechange");
  }
  function update(patch: Partial<ViewerState>) {
    if (
      disposed ||
      !(Object.keys(patch) as (keyof ViewerState)[]).some(
        (k) => state[k] !== patch[k]
      )
    )
      return;
    state = Object.freeze({ ...state, ...patch });
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(notify);
    }
  }
  function command(mode: CameraMode, seek?: number) {
    if (
      !handler ||
      state.view !== "3d" ||
      (flying(mode) && !state.flightAvailable)
    )
      return false;
    handler(mode, seek);
    return true;
  }
  const api: ViewerControls = {
    getState: () => state,
    on(event, fn) {
      if (disposed) return () => {};
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn);
      return () => {
        set.delete(fn);
      };
    },
    camera: {
      reset() {
        if (!command("orbit")) return false;
        reset();
        return true;
      },
      setView: (view) => (view === "top" || view === "orbit") && command(view),
      startRotation: () => command("rotate"),
      stopRotation: () => state.cameraMode === "rotate" && command("orbit"),
    },
    flight: {
      play: () => command("flight"),
      pause: () => state.cameraMode === "flight" && command("paused"),
      resume: () => state.cameraMode === "paused" && command("flight"),
      stop: () => flying(state.cameraMode) && command("orbit"),
      seek: (p) =>
        Number.isFinite(p) && p >= 0 && p <= 1 && command("paused", p),
    },
  };
  return {
    api,
    update,
    bind(fn: Handler) {
      handler = fn;
      return () => {
        if (handler === fn) handler = undefined;
      };
    },
    finish() {
      ended = true;
    },
    clear() {
      handler = undefined;
      ended = false;
      update(idle);
    },
    destroy() {
      disposed = true;
      handler = undefined;
      listeners.clear();
      state = Object.freeze({ ...state, ...idle });
    },
  };
}
export type Controller = ReturnType<typeof createController>;
