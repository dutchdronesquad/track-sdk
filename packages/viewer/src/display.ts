import {
  viewerScenes,
  type TrackDrawViewerOptions as Options,
  type ViewerScene,
  type ViewerView,
} from "./viewer-options";
import type { ViewerLayers } from "./controller";

const aliases = {
  initialView: "view",
  scene3D: "scene",
  presentation: "background",
  showGrid3D: "layers.grid",
  showRaceLineCurtain: "layers.curtain",
  showObstacleNumbers: "layers.obstacleNumbers",
  showViewControls: "controls",
  showScenePicker: "controls",
  showResetControl: "controls",
} as const;
const warned = new Set<string>();
function defaults(o: Options) {
  const background = o.background ?? o.presentation ?? "framed";
  const transparent = background === "transparent";
  const layers: ViewerLayers = {
    raceLine: o.layers?.raceLine ?? true,
    curtain:
      o.layers?.curtain ??
      (o.showRaceLineCurtain === false ||
      (transparent && !o.showRaceLineCurtain)
        ? false
        : "auto"),
    obstacleNumbers:
      o.layers?.obstacleNumbers ?? o.showObstacleNumbers ?? false,
    grid: o.layers?.grid ?? o.showGrid3D ?? false,
  };
  return {
    background,
    scene: o.scene ?? o.scene3D ?? "auto",
    view: o.view ?? o.initialView ?? (transparent ? "3d" : "2d"),
    layers,
  };
}
const validLayer = (key: string, value: unknown) =>
  ["raceLine", "curtain", "obstacleNumbers", "grid"].includes(key) &&
  (typeof value === "boolean" || (key === "curtain" && value === "auto"));

// Keep the last host inputs separate from visitor choices across renders and sources.
export function createDisplay() {
  let config: ReturnType<typeof defaults> | undefined;
  let current: Options;
  let view: ViewerView, scene: ViewerScene, layers: Readonly<ViewerLayers>;
  let gridOverride: boolean | undefined;
  function refreshGrid() {
    const venue =
      scene === "auto" ? (current.design.field.venue ?? "grid") : scene;
    const grid =
      gridOverride ??
      current.layers?.grid ??
      (view === "2d" || venue === "grid" || current.showGrid3D === true);
    if (grid !== layers.grid) layers = Object.freeze({ ...layers, grid });
  }
  let render: (() => void) | undefined;
  function setView(next: ViewerView) {
    if (!render || (next !== "2d" && next !== "3d")) return false;
    if (current.view === undefined || !current.onViewChange) {
      view = next;
      refreshGrid();
      render();
    }
    current.onViewChange?.(next);
    return true;
  }
  function setScene(next: ViewerScene) {
    if (!render || !viewerScenes.includes(next)) return false;
    scene = next;
    refreshGrid();
    render();
    current.onSceneChange?.(next);
    return true;
  }
  function setLayers(patch: Partial<ViewerLayers>) {
    if (
      !render ||
      !patch ||
      typeof patch !== "object" ||
      Array.isArray(patch) ||
      !Object.entries(patch).every(([k, v]) => validLayer(k, v))
    )
      return false;
    if (patch.grid !== undefined) gridOverride = patch.grid;
    if (
      Object.entries(patch).every(
        ([k, v]) => layers[k as keyof ViewerLayers] === v
      )
    )
      return true;
    layers = Object.freeze({ ...layers, ...patch });
    render();
    return true;
  }
  return {
    setView,
    setScene,
    setLayers,
    configure(options: Options, refresh: () => void) {
      const env = (globalThis as { process?: { env?: { NODE_ENV?: string } } })
        .process?.env?.NODE_ENV;
      if (
        env === "development" ||
        (!env && globalThis.location?.hostname === "localhost")
      ) {
        for (const name of Object.keys(aliases) as (keyof typeof aliases)[]) {
          if (options[name] === undefined || warned.has(name)) continue;
          warned.add(name);
          console.warn(`TrackDraw: use ${aliases[name]} instead of ${name}.`);
        }
      }
      const next = defaults(options);
      if (
        !config ||
        options.view !== current.view ||
        (options.view !== undefined && options.onViewChange)
      )
        view = next.view;
      if (config?.scene !== next.scene) scene = next.scene;
      const merged = { ...next.layers };
      for (const k of Object.keys(merged) as (keyof ViewerLayers)[]) {
        if (config?.layers[k] === next.layers[k])
          Object.assign(merged, { [k]: layers[k] });
      }
      if (
        !config ||
        Object.entries(merged).some(
          ([k, v]) => layers[k as keyof ViewerLayers] !== v
        )
      )
        layers = Object.freeze(merged);
      if (
        current?.layers?.grid !== options.layers?.grid ||
        current?.showGrid3D !== options.showGrid3D
      )
        gridOverride = undefined;
      config = next;
      current = options;
      refreshGrid();
      render = refresh;
    },
    props() {
      const { controls } = current;
      const transparent = config?.background === "transparent";
      const enabled = (
        name: "camera" | "view" | "flight" | "scene",
        fallback: boolean
      ) =>
        controls === undefined
          ? fallback
          : controls === "auto"
            ? name !== "scene"
            : !!controls && controls.includes(name);
      return {
        ...current,
        view,
        scene3D: scene,
        presentation: config?.background,
        layers,

        showViewControls: enabled(
          "view",
          current.showViewControls ?? !transparent
        ),
        showScenePicker: enabled("scene", current.showScenePicker ?? false),
        showResetControl:
          controls === undefined
            ? current.showResetControl
            : transparent && enabled("camera", false),
        showCameraControls: enabled(
          "camera",
          !transparent && current.showViewControls !== false
        ),
        showFlightControls: enabled("flight", true),
      };
    },
    detach() {
      render = undefined;
    },
  };
}
