import type { FpvSettings } from "./lib/track/fpv-settings";
import type { TrackViewerLabels } from "./i18n/labels";
import type { MeasurementUnitSystem } from "./types";
import type { ViewerDesign } from "@trackdraw/schema/snapshot/types";
import type { AssetResolver } from "@trackdraw/schema/assets/asset-url";

import { viewerScenes } from "@trackdraw/schema/presentation";
export { viewerScenes };
export type ViewerScene = (typeof viewerScenes)[number];

export type ViewerView = "2d" | "3d";

export interface ViewerViewState {
  view: ViewerView;
  available3D: boolean;
}

export interface ViewerCamera3D {
  position: [number, number, number];
  target: [number, number, number];
  minDistance?: number;
}

export interface ViewerFlyThrough extends Partial<FpvSettings> {
  autoplay?: boolean;
  /** Repeat closed laps without the takeoff. Open lines always stop. */
  loop?: boolean;
  showControls?: boolean;
  /** Defaults to the first flyable Race Line. */
  raceLineId?: string;
}

export interface TrackDrawViewerOptions {
  design: ViewerDesign;
  /** Share gestures with the page (default), capture them or disable course interaction. */
  interaction?: "page" | "full" | "none";
  /** Transparent bounded 3D scene; defaults to framed viewing. */
  presentation?: "framed" | "transparent";
  /** Minimal reset overlay; defaults to true in transparent presentation. */
  showResetControl?: boolean;
  initialView?: ViewerView;
  /** Controlled mode for hosts that provide their own view buttons. */
  view?: ViewerView;
  showViewControls?: boolean;
  onViewChange?: (view: ViewerView) => void;
  /** Reports the effective mode, including WebGL fallback. */
  onViewStateChange?: (state: ViewerViewState) => void;
  /** Optional initial framing for compact obstacle previews. Orbit remains interactive. */
  camera3D?: ViewerCamera3D;
  /** Enable framed 3D Race Line playback. */
  flyThrough?: ViewerFlyThrough;
  /** Start orbiting the current target in 3D. */
  autoRotate?: boolean;
  /** Show top view and rotation buttons in framed 3D. */
  showCameraControls?: boolean;
  /** Show the orientation overlay. Defaults to false. */
  show3DAxes?: boolean;
  /** Transient solid colours for unprinted panel-frame gate backs, keyed by shape ID. */
  gateBackColors?: Readonly<Record<string, string>>;
  assetsBaseUrl?: string;
  /** Overrides assetsBaseUrl, for example with validated archive object URLs. */
  assetResolver?: AssetResolver;
  unitSystem?: MeasurementUnitSystem;
  /** Framed 3D only. Defaults to the saved venue, otherwise the grid. */
  scene3D?: ViewerScene;
  /** Opt into a built-in scene picker when framed 3D is active. */
  showScenePicker?: boolean;
  /** Reports a visitor choice, including Auto. */
  onSceneChange?: (scene: ViewerScene) => void;
  showGrid3D?: boolean;
  showSafetyNets?: boolean;
  /** Show the translucent surface under the Race Line. Defaults to off in transparent presentation and on in framed 3D. */
  showRaceLineCurtain?: boolean;
  theme?: "light" | "dark";
  labels?: Partial<TrackViewerLabels["canvasOverlay"]>;
  showObstacleNumbers?: boolean;
  /** Test-only: force the WebGL-unsupported fallback path. */
  forceWebglUnsupported?: boolean;
}
