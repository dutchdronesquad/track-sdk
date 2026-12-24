import { createDisplay } from "./display";
import type {
  ViewerView,
  ViewerScene,
  ViewerViewState,
} from "./viewer-options";
export interface ViewerLayers {
  raceLine: boolean;
  curtain: boolean | "auto";
  obstacleNumbers: boolean;
  grid: boolean;
}
export interface ViewerCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}
export interface ViewerEvents {
  statechange: ViewerState;
  flightprogress: ViewerState;
  flightend: ViewerState;
  error: { code: "asset-failed" | "webgl-lost"; message: string };
}

export type CameraMode = "orbit" | "rotate" | "top" | "flight" | "paused";
export type ViewerState = Readonly<
  ViewerViewState & {
    scene: ViewerScene;
    cameraReady: boolean;
    cameraMode: CameraMode;
    flightAvailable: boolean;
    timeSeconds: number;
    speedMps: number;
    layers: Readonly<ViewerLayers>;
    sceneFit: "fits" | "too-large";
    durationSeconds: number;
  }
>;
export type ViewerEvent = keyof ViewerEvents;
export interface ViewerControls {
  getState(): ViewerState;
  on<K extends ViewerEvent>(
    event: K,
    listener: (payload: ViewerEvents[K]) => void
  ): () => void;
  setView(view: ViewerView): boolean;
  setScene(scene: ViewerScene): boolean;
  setLayers(layers: Partial<ViewerLayers>): boolean;
  readonly camera: {
    fit(): boolean;
    top(): boolean;
    rotate(on?: boolean): boolean;
    getPose(): ViewerCameraPose | null;
    setPose(pose: ViewerCameraPose): boolean;
  };
  readonly flight: {
    play(): boolean;
    pause(): boolean;
    stop(): boolean;
    seek(seconds: number): boolean;
    setSpeed(metresPerSecond: number): boolean;
  };
}
type PoseBinding = {
  get: () => ViewerCameraPose | null;
  set: (pose: ViewerCameraPose) => void;
};
type Handler = (mode: CameraMode, seek?: number) => void;
const idle = {
  cameraReady: false,
  cameraMode: "orbit" as const,
  flightAvailable: false,
  timeSeconds: 0,
  speedMps: 7,
  durationSeconds: 0,
};
const flying = (mode: CameraMode) => mode === "flight" || mode === "paused";

export function createController(reset: () => void) {
  const display = createDisplay();
  let fitPlan: (() => boolean) | undefined;
  let poses: PoseBinding | undefined;
  let speed: ((value: number) => void) | undefined;
  let state: ViewerState = Object.freeze({
    ...idle,
    sceneFit: "fits",
    layers: Object.freeze({
      raceLine: true,
      curtain: "auto",
      grid: false,
      obstacleNumbers: false,
    }),
    view: "2d",
    available3D: false,
    scene: "auto",
  });
  let previous = state;
  let handler: Handler | undefined;
  let disposed = false,
    scheduled = false,
    ended = false;
  const listeners: {
    [K in ViewerEvent]: Set<(payload: ViewerEvents[K]) => void>;
  } = {
    statechange: new Set(),
    flightprogress: new Set(),
    flightend: new Set(),
    error: new Set(),
  };
  function emit<K extends ViewerEvent>(event: K, value: ViewerEvents[K]) {
    if (disposed) return;
    listeners[event].forEach((fn) => {
      try {
        fn(value);
      } catch (error) {
        globalThis.reportError?.(error);
      }
    });
  }
  function notify() {
    scheduled = false;
    if (disposed) return;
    const before = previous,
      next = state;
    previous = next;
    if (ended && !flying(next.cameraMode)) {
      ended = false;
      emit("flightend", next);
    }
    if (next.timeSeconds !== before.timeSeconds && flying(next.cameraMode))
      emit("flightprogress", next);
    emit("statechange", next);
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
    setView: (view) =>
      (view !== "3d" || state.available3D) && display.setView(view),
    setLayers: display.setLayers,
    setScene: display.setScene,
    on(event, fn) {
      if (disposed) return () => {};
      const set = listeners[event];
      set.add(fn);
      return () => {
        set.delete(fn);
      };
    },
    camera: {
      getPose: () => (state.cameraReady && poses ? poses.get() : null),
      setPose(pose) {
        if (
          !poses ||
          !state.cameraReady ||
          !pose ||
          ![pose.position, pose.target].every(
            (v) =>
              Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
          ) ||
          pose.position.every((v, i) => v === pose.target[i]) ||
          !command("orbit")
        )
          return false;
        poses.set(pose);
        return true;
      },
      fit() {
        if (state.view === "2d") return fitPlan?.() ?? false;
        if (!command("orbit")) return false;
        reset();
        return true;
      },
      top: () => command("top"),
      rotate: (on = true) =>
        on
          ? command("rotate")
          : state.cameraMode === "rotate" && command("orbit"),
    },
    flight: {
      play: () => command("flight"),
      pause: () => state.cameraMode === "flight" && command("paused"),
      stop: () => flying(state.cameraMode) && command("orbit"),
      seek: (p) =>
        Number.isFinite(p) &&
        p >= 0 &&
        state.durationSeconds > 0 &&
        p <= state.durationSeconds &&
        command("paused", p / state.durationSeconds),
      setSpeed(value) {
        if (
          !speed ||
          !state.cameraReady ||
          !state.flightAvailable ||
          !Number.isFinite(value) ||
          value < 1 ||
          value > 40
        )
          return false;
        speed(value);
        return true;
      },
    },
  };
  return {
    api,
    display,
    error(code: ViewerEvents["error"]["code"], message: string) {
      emit("error", { code, message });
    },
    bindPlan(fit: () => boolean) {
      fitPlan = fit;
      return () => {
        if (fitPlan === fit) fitPlan = undefined;
      };
    },
    bindPose(binding: PoseBinding) {
      poses = binding;
      return () => {
        if (poses === binding) poses = undefined;
      };
    },
    bindSpeed(fn: (value: number) => void) {
      speed = fn;
      return () => {
        if (speed === fn) speed = undefined;
      };
    },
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
      display.detach();
      fitPlan = undefined;
      poses = undefined;
      speed = undefined;
      Object.values(listeners).forEach((set) => set.clear());
      state = Object.freeze({ ...state, ...idle });
    },
  };
}
export type Controller = ReturnType<typeof createController>;
