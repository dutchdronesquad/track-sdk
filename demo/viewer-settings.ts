import type { MountTrackOptions } from "@trackdraw/viewer";
import type { PresentationOptions } from "@trackdraw/schema/presentation";

type Setting =
  | keyof MountTrackOptions
  | `flyThrough.${keyof NonNullable<PresentationOptions["flyThrough"]>}`;
type Entry = [Setting, string, string, string];
export const settings = [
  {
    id: "scene",
    title: "Scenes",
    items: [
      [
        "scene3D",
        '"auto" | "grid" | "daylight" | "hall" | "alkmaar"',
        '"auto"',
        "Auto uses the saved venue or Grid. Choose alkmaar for Sportpaleis Alkmaar. Only framed 3D shows scenery.",
      ],
      [
        "showGrid3D",
        "boolean",
        "false",
        "Overlay a measurement grid on a venue. This is separate from choosing Grid as the scene.",
      ],
      [
        "showSafetyNets",
        "boolean",
        "true",
        "Show the safety nets where the venue includes them.",
      ],
    ],
  },
  {
    id: "race-line",
    title: "Race Line and numbering",
    items: [
      [
        "showRaceLineCurtain",
        "boolean",
        "true",
        "Hide the sheet below the Race Line with false. The line stays visible. The curtain is off by default in transparent mode and hidden during flight.",
      ],
      [
        "showObstacleNumbers",
        "boolean",
        "false",
        "Number obstacles in flight order on the 2D plan.",
      ],
    ],
  },
  {
    id: "loading",
    title: "Loading",
    items: [
      [
        "source",
        "string | URL | Blob | ViewerDesignSnapshot",
        "required",
        "Pass a snapshot or archive URL, a local File or Blob, or a snapshot object. Use setSource() to replace it.",
      ],
      [
        "signal",
        "AbortSignal",
        "none",
        "Cancel the initial load when the host unmounts. Destroy the viewer after mounting.",
      ],
      [
        "assetsBaseUrl",
        "string",
        "built-in URLs",
        "Override the base for asset paths. Archive assets take precedence.",
      ],
    ],
  },
  {
    id: "view-options",
    title: "2D and 3D",
    items: [
      [
        "initialView",
        '"2d" | "3d"',
        '"2d"',
        "Choose the opening view at mount. Transparent starts in 3D. Without WebGL 2 the viewer falls back to 2D.",
      ],
      [
        "view",
        '"2d" | "3d"',
        "uncontrolled",
        "Overrides initialView. If you control the view, reflect changes back through update().",
      ],
      [
        "unitSystem",
        '"metric" | "imperial"',
        '"metric"',
        "Change displayed measurements. Camera coordinates stay in metres.",
      ],
    ],
  },
  {
    id: "theme-options",
    title: "Theme and presentation",
    items: [
      [
        "theme",
        '"light" | "dark"',
        '"light"',
        "Style the viewer independently of the page.",
      ],
      [
        "presentation",
        '"framed" | "transparent"',
        '"framed"',
        "Transparent fits the track and its floor over your page. It disables scenery and flight.",
      ],
      [
        "gateBackColors",
        "Record<string, string>",
        "none",
        "Map shape IDs to solid colours for unprinted panel gate backs.",
      ],
      [
        "labels",
        "Partial<TrackViewerLabels['canvasOverlay']>",
        "English labels",
        "Replace individual controls or messages, such as fitToWindow.",
      ],
    ],
  },
  {
    id: "camera",
    title: "Camera",
    items: [
      [
        "camera3D",
        "{ position: [x,y,z], target: [x,y,z], minDistance?: number }",
        "fitted course overview",
        "Set two triples of metres. Y is height. The framed orbit minimum is 8 m unless you supply a positive minDistance. Transparent fits the course automatically.",
      ],
      ["autoRotate", "boolean", "false", "Start orbiting the target in 3D."],
    ],
  },
  {
    id: "controls",
    title: "Built-in controls",
    items: [
      [
        "interaction",
        '"page" | "full" | "none"',
        '"page"',
        "Scroll the page over the viewer and hold Ctrl or Cmd to zoom. Full captures gestures. None leaves only the controls interactive.",
      ],
      [
        "showViewControls",
        "boolean",
        "true",
        "Show the 2D and 3D switch when 3D is available. Defaults to false in transparent mode.",
      ],
      [
        "showScenePicker",
        "boolean",
        "false",
        "Offer a venue menu in framed 3D. Auto restores the saved venue or Grid.",
      ],
      ["show3DAxes", "boolean", "false", "Show the orientation axes."],
      [
        "showCameraControls",
        "boolean",
        "false",
        "Show rotation and top view buttons in framed 3D.",
      ],
      [
        "showResetControl",
        "boolean",
        "false",
        "Show a reset button in 3D. Defaults to true in transparent mode.",
      ],
    ],
  },
  {
    id: "flight",
    title: "Flight",
    items: [
      [
        "flyThrough",
        "object",
        "not set",
        "Pass {} to enable playback on a flyable Race Line in framed 3D. Presentation JSON rejects flight with transparent mode.",
      ],
      [
        "flyThrough.raceLineId",
        "string (1–256 characters)",
        "first flyable line",
        "Choose the Race Line by shape ID.",
      ],
      [
        "flyThrough.autoplay",
        "boolean",
        "false",
        "Start playback automatically when available.",
      ],
      [
        "flyThrough.loop",
        "boolean",
        "false",
        "Repeat a closed lap without repeating takeoff. Open lines stop at the end.",
      ],
      [
        "flyThrough.showControls",
        "boolean",
        "true",
        "Show playback controls. Keep the flight enabled when using your own buttons.",
      ],
      [
        "flyThrough.speedMps",
        "number, 1–40",
        "7",
        "Speed in metres per second, rounded to a whole number.",
      ],
      [
        "flyThrough.fov",
        "number, 40–120",
        "72",
        "Vertical field of view in degrees.",
      ],
      [
        "flyThrough.uptilt",
        "number, 0–60",
        "0",
        "Tilt the camera upwards in degrees.",
      ],
      [
        "flyThrough.bankingEnabled",
        "boolean",
        "true",
        "Roll the camera through turns.",
      ],
    ],
  },
  {
    id: "callbacks",
    title: "Host callbacks and testing",
    items: [
      [
        "onViewChange",
        '(view: "2d" | "3d") => void',
        "none",
        "Receive a visitor’s view choice.",
      ],
      [
        "onViewStateChange",
        "({ view, available3D }) => void",
        "none",
        "Read the effective view and 3D availability, including fallback.",
      ],
      [
        "onSceneChange",
        "(scene: ViewerScene) => void",
        "none",
        "Receive a picker choice, including auto.",
      ],
      [
        "forceWebglUnsupported",
        "boolean",
        "false",
        "Simulate 2D fallback for tests only.",
      ],
    ],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  items: readonly Entry[];
}[];
export const hostOnly = new Set<Setting>([
  "source",
  "signal",
  "view",
  "labels",
  "gateBackColors",
  "assetsBaseUrl",
  "onViewChange",
  "onSceneChange",
  "onViewStateChange",
  "forceWebglUnsupported",
]);
export function previewOnly(name: Setting) {
  return (
    name.startsWith("flyThrough") ||
    name === "autoRotate" ||
    name === "showCameraControls"
  );
}
export const settingId = (name: Setting) =>
  name === "showRaceLineCurtain" ? "curtain" : name;
