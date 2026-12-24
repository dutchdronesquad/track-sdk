import type { ViewerEvent, ViewerState } from "@trackdraw/viewer";

export const methods = [
  {
    id: "mount",
    title: "Mount and track",
    items: [
      [
        "mountTrack",
        "Load a track and show it",
        "mountTrack(element, options): Promise<MountedTrack>",
        "Pass an existing HTMLElement or CSS selector and MountTrackOptions with a source. The promise rejects on load, validation or abort errors. A resolved handle does not mean the 3D camera is ready.",
      ],
      [
        "createTrackDrawViewer",
        "Render a design directly",
        "createTrackDrawViewer(element, options): TrackDrawViewerHandle",
        "Pass an HTMLElement and complete TrackDrawViewerOptions including design. This synchronous handle takes prepared data. It has no setSource().",
      ],
      [
        "setView",
        "Switch views",
        'setView(view: "2d" | "3d"): boolean',
        "In controlled mode the host receives the request through onViewChange.",
      ],
      [
        "setScene",
        "Switch venues",
        "setScene(scene: ViewerScene): boolean",
        "Choose a venue or restore auto.",
      ],
      [
        "setLayers",
        "Toggle layers",
        "setLayers(layers: Partial<ViewerLayers>): boolean",
        "Change the Race Line, curtain, grid or obstacle numbers.",
      ],
      [
        "update",
        "Change settings, or switch 2D and 3D",
        "update(options): void",
        "MountedTrack merges partial display options, excluding source and signal. TrackDrawViewerHandle replaces the complete options, including design. Set view to '2d' or '3d' for host control. Reflect onViewChange back into view or return to automatic control with view: undefined. initialView only sets the opening view.",
      ],
      [
        "setSource",
        "Replace the track",
        "setSource(source: TrackSource): Promise<boolean>",
        "MountedTrack only. Pass a URL, string, Blob or snapshot. True means replaced. False means superseded or destroyed. Load errors reject and leave the previous track visible. Settings and subscriptions survive successful replacement.",
      ],
    ],
  },
  {
    id: "camera",
    title: "Camera",
    items: [
      [
        "resetOverview",
        "Fit a transparent course again",
        "resetOverview(): void",
        "Restore the fitted overview in transparent mode. This is a reset request, not a readiness check.",
      ],
      [
        "camera.top",
        "Look from above",
        "camera.top(): boolean",
        "Show a top-down overview.",
      ],
      [
        "camera.fit",
        "Fit the course",
        "camera.fit(): boolean",
        "Restore the configured camera or fit the current viewport.",
      ],
      [
        "camera.rotate",
        "Toggle rotation",
        "camera.rotate(on = true): boolean",
        "Start rotation or pass false to stop.",
      ],
      [
        "camera.getPose",
        "Read the camera",
        "camera.getPose(): ViewerCameraPose | null",
        "Read position and target in metres when ready.",
      ],
      [
        "camera.setPose",
        "Move the camera",
        "camera.setPose(pose: ViewerCameraPose): boolean",
        "Pass distinct position and target triples in metres.",
      ],
    ],
  },
  {
    id: "flight",
    title: "Flight",
    items: [
      [
        "flight.play",
        "Start or continue a lap",
        "flight.play(): boolean",
        "Enter flight mode or resume a paused flight. Requires a playable Race Line.",
      ],
      [
        "flight.pause",
        "Hold the camera on the line",
        "flight.pause(): boolean",
        "Pause playback. Returns false unless cameraMode is flight.",
      ],
      [
        "flight.setSpeed",
        "Set playback speed",
        "flight.setSpeed(metresPerSecond: number): boolean",
        "Choose 1 to 40 m/s without moving the pilot.",
      ],
      [
        "flight.seek",
        "Jump to a point and pause",
        "flight.seek(seconds: number): boolean",
        "Seek within the duration in seconds.",
      ],
      [
        "flight.stop",
        "End the lap",
        "flight.stop(): boolean",
        "Return to orbit and reset progress. Returns false outside flight or paused mode. Stopping does not emit flightend.",
      ],
    ],
  },
  {
    id: "cleanup",
    title: "State and cleanup",
    items: [
      [
        "getState",
        "What the viewer shows now",
        "getState(): ViewerState",
        "Read a frozen snapshot. Its identity stays stable until a value changes. Read it before waiting for events.",
      ],
      [
        "on",
        "Listen for changes",
        "on<K extends ViewerEvent>(event: K, listener: (payload: ViewerEvents[K]) => void): () => void",
        "Subscribe to one event. Call the returned function to remove the listener. Delivery is batched and there is no initial callback.",
      ],
      [
        "destroy",
        "Remove the viewer and free memory",
        "destroy(): void",
        "Unmount, clear listeners and release resources. MountedTrack also aborts pending replacements and frees archive URLs. Repeated calls are safe. Discard the handle and mount again to restart.",
      ],
    ],
  },
] as const;
export const methodId = (name: string) => name.replace(".", "-");
export const mainEvents = {
  statechange: ["Buttons and labels", "Anything in the state changed"],
  flightprogress: [
    "A timeline",
    "The position on the lap moved, about ten times a second",
  ],
  flightend: [
    "What comes after the lap",
    "A lap reached the end. A repeating lap never does",
  ],
  error: [
    "Runtime failures",
    "A track asset fails or the WebGL context is lost",
  ],
} satisfies Record<ViewerEvent, [string, string]>;
export const fields = {
  view: ['"2d" "3d"', "What is on screen, also after a fallback"],
  available3D: ["true false", "false without WebGL2"],
  scene: ['"auto" "grid" …', "The chosen scene"],
  cameraReady: ["true false", "3D accepts commands"],
  cameraMode: [
    '"orbit" "rotate" "top" "flight" "paused"',
    "What the camera is doing",
  ],
  flightAvailable: ["true false", "flight is on and there is a Race Line"],
  timeSeconds: ["number", "Elapsed time in seconds"],
  speedMps: ["number", "Speed in metres per second"],
  layers: ["ViewerLayers", "Selected course layers"],
  sceneFit: ["fits or too-large", "Whether the course fits the venue"],
  durationSeconds: ["number", "Length of the lap at this speed"],
} satisfies Record<keyof ViewerState, [string, string]>;
