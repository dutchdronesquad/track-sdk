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
        "camera.setView",
        "Look from above, or orbit",
        'camera.setView(view: "top" | "orbit"): boolean',
        "Switch the 3D camera mode, leaving flight or rotation. This does not switch between 2D and 3D. Other values return false.",
        "camera.top() and camera.fit() replace these two modes.",
      ],
      [
        "camera.reset",
        "Back to the opening position",
        "camera.reset(): boolean",
        "Leave the current mode and reset the camera to its starting pose.",
        "camera.fit() replaces reset().",
      ],
      [
        "camera.startRotation",
        "Turn slowly around the course",
        "camera.startRotation(): boolean",
        "Enter rotate mode around the current target. This leaves flight.",
        "Use camera.rotate(true).",
      ],
      [
        "camera.stopRotation",
        "Stop turning",
        "camera.stopRotation(): boolean",
        "Return to orbit. Returns false outside rotate mode.",
        "Use camera.rotate(false).",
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
        "flight.resume",
        "Continue a paused lap",
        "flight.resume(): boolean",
        "Continue from the current position. Returns false unless paused.",
        "Removed in favour of flight.play(), which already resumes.",
      ],
      [
        "flight.seek",
        "Jump to a point and pause",
        "flight.seek(progress: number): boolean",
        "Pass a finite fraction from 0 to 1 inclusive. For example, viewer.flight.seek(0.5) pauses halfway. Out-of-range values return false. Watch statechange and flightprogress for the new position.",
        "The argument changes to seconds. State replaces progress with timeSeconds.",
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
        "on(event: ViewerEvent, listener: (state: ViewerState) => void): () => void",
        "Subscribe to one event. Call the returned function to remove the listener. Delivery is batched and there is no initial callback.",
        "Only statechange, flightprogress and flightend remain. A separate error event is planned.",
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
  statechange:
    "Refresh buttons and labels whenever state changes. Changes in one turn can share a notification.",
  flightprogress:
    "Update the timeline when progress changes during flight or a seek. Playback reports roughly ten times per second.",
  flightend:
    "Run the next step when a flight finishes naturally. Manual stops and repeating laps do not emit this event.",
} satisfies Partial<Record<ViewerEvent, string>>;
export const temporaryEvents = {
  viewchange: "The effective view or 3D availability changed.",
  scenechange: "The selected scene changed.",
  camerachange: "The camera mode changed.",
  flightstart: "Entered flight or paused mode, including a seek from orbit.",
  flightpause: "Entered paused mode.",
  flightresume: "Moved from paused to flight.",
  flightstop: "Left playback without natural completion.",
} satisfies Record<Exclude<ViewerEvent, keyof typeof mainEvents>, string>;
export const fields = {
  view: ["2d · 3d", "Effective view after fallback."],
  available3D: [
    "boolean",
    "WebGL 2 is usable. Starts false while support is checked.",
  ],
  scene: [
    "auto · grid · daylight · hall · alkmaar",
    "Selected scene. Auto stays auto even when a venue is shown.",
  ],
  cameraReady: ["boolean", "The active 3D camera accepts commands."],
  cameraMode: [
    "orbit · rotate · top · flight · paused",
    "Use this for the play label, even after a visitor changes the mode.",
  ],
  flightAvailable: [
    "boolean",
    "A playable path is configured. Also check view and cameraReady.",
  ],
  progress: [
    "number, 0 to 1",
    "Fraction of the flight. Resets to zero outside playback.",
  ],
  durationSeconds: [
    "number",
    "Duration at the current speed, zero without a flight.",
  ],
} satisfies Record<keyof ViewerState, [string, string]>;
