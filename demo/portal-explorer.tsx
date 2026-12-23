import { Play, Pause, Square } from "lucide-react";
import {
  viewerScenes,
  type PresentationOptions,
} from "@trackdraw/schema/presentation";
import { scenes } from "./portal-settings";
import type { useViewer } from "./portal-viewer";

type Viewer = ReturnType<typeof useViewer>;

export function playbackHint(
  { state, error }: Viewer,
  options: PresentationOptions
) {
  if (error) return error;
  if (!state) return "Loading the viewer…";
  if (!state.available3D) return "3D is unavailable. The map still works.";
  if (options.presentation === "transparent")
    return "Select a framed preset in Configure to fly.";
  if (state.view === "2d") return "Switch to 3D to fly.";
  if (!options.flyThrough) return "Enable flight in Configure.";
  if (!state.cameraReady) return "Preparing the camera…";
  return state.flightAvailable
    ? ""
    : "No playable race line. Explore the overview or choose Flight circuit.";
}

export function Explorer({
  viewer,
  options,
  change,
  record,
}: {
  viewer: Viewer;
  options: PresentationOptions;
  change: (patch: PresentationOptions) => void;
  record: (command: string) => void;
}) {
  const { state, handle } = viewer;
  const transparent = options.presentation === "transparent";
  const curtain = options.showRaceLineCurtain ?? !transparent;
  const ready = !!state?.cameraReady;
  const mode = state?.cameraMode;
  const reason = playbackHint(viewer, options);
  const flight = !reason;
  const running = mode === "flight",
    paused = mode === "paused";
  function run(code: string, action: () => unknown) {
    action();
    record("viewer." + code);
  }
  return (
    <>
      <h3>View</h3>
      <div className="lab-tabs">
        {(["2d", "3d"] as const).map((view) => (
          <button
            key={view}
            aria-pressed={state?.view === view}
            disabled={view === "3d" && !state?.available3D}
            onClick={() =>
              run('update({ view: "' + view + '" })', () =>
                change({ initialView: view })
              )
            }
          >
            {view.toUpperCase()}
          </button>
        ))}
      </div>
      <label>
        Scene
        <select
          disabled={!ready || transparent}
          value={state?.scene ?? options.scene3D ?? "auto"}
          onChange={(e) => {
            const scene3D = viewerScenes.find((s) => s === e.target.value);
            run('update({ scene3D: "' + scene3D + '" })', () =>
              change({ scene3D })
            );
          }}
        >
          {viewerScenes.map((s) => (
            <option key={s} value={s}>
              {scenes[s]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Race line curtain
        <input
          type="checkbox"
          checked={curtain}
          disabled={!ready || running || paused}
          onChange={() => {
            run("update({ showRaceLineCurtain: " + !curtain + " })", () =>
              change({ showRaceLineCurtain: !curtain })
            );
          }}
        />
      </label>
      <h3>Camera</h3>
      <button
        className="lab-button"
        disabled={!ready}
        onClick={() => {
          const pose = mode === "top" ? "orbit" : "top";
          run('camera.setView("' + pose + '")', () =>
            handle.current?.camera.setView(pose)
          );
        }}
      >
        {mode === "top" ? "Orbit view" : "Top view"}
      </button>
      <button
        className="lab-button"
        disabled={!ready}
        onClick={() => {
          const method = mode === "rotate" ? "stopRotation" : "startRotation";
          run("camera." + method + "()", () =>
            handle.current?.camera[method]()
          );
        }}
      >
        {mode === "rotate" ? "Stop rotation" : "Start rotation"}
      </button>
      <button
        className="lab-button"
        disabled={!ready}
        onClick={() =>
          run("camera.reset()", () => handle.current?.camera.reset())
        }
      >
        Reset camera
      </button>
      <h3>Flight</h3>
      {reason && <p role="status">{reason}</p>}
      <button
        className="lab-button hot"
        disabled={!flight}
        onClick={() => {
          const method = running ? "pause" : paused ? "resume" : "play";
          run("flight." + method + "()", () =>
            handle.current?.flight[method]()
          );
        }}
      >
        {running ? <Pause size={15} /> : <Play size={15} />}
        {running ? "Pause" : paused ? "Resume" : "Play"}
      </button>
      <button
        className="lab-button"
        disabled={!flight || !(running || paused)}
        onClick={() =>
          run("flight.stop()", () => handle.current?.flight.stop())
        }
      >
        <Square size={14} />
        Stop
      </button>
      <label>
        Seek {Math.round((state?.progress ?? 0) * 100)}%
        <input
          type="range"
          min="0"
          max="1"
          step=".001"
          disabled={!flight}
          value={state?.progress ?? 0}
          onChange={(e) => {
            const p = e.target.valueAsNumber;
            run("flight.seek(" + p + ")", () => handle.current?.flight.seek(p));
          }}
        />
      </label>
      <a href="/docs/events">Event reference →</a>
    </>
  );
}

export function Inspector({ viewer }: { viewer: Viewer }) {
  const { state, log } = viewer;
  return (
    <div className="inspect-grid">
      <section>
        <h2>Viewer state</h2>
        <pre>{JSON.stringify(state, null, 2)}</pre>
      </section>
      <section>
        <div className="lab-between">
          <h2>Events</h2>
          <button className="lab-button" onClick={viewer.clear}>
            Clear
          </button>
        </div>
        <pre>{log.join("\n") || "Waiting for an action…"}</pre>
      </section>
    </div>
  );
}
