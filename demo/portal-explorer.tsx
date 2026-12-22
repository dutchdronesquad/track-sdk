import { useState } from "react";
import { ArrowRight, Play, Pause, Square } from "lucide-react";
import { viewerScenes } from "@trackdraw/schema/presentation";
import { sampleSnapshot } from "./examples";
import { layouts, narrowCamera, wideCamera } from "./portal-model";
import { Code, Screen, useViewer } from "./portal-viewer";
import { LayoutPicker, scenes } from "./portal-settings";
const explorerOptions = {
  source: sampleSnapshot(layouts[0].design),
  camera3D:
    typeof window !== "undefined" && window.innerWidth <= 800
      ? narrowCamera
      : wideCamera,
  initialView: "3d",
  showViewControls: false,
  show3DAxes: false,
  scene3D: "alkmaar",
  flyThrough: { showControls: false, loop: false },
} as const;
export function Explorer() {
  const viewer = useViewer(explorerOptions, true);
  const [curtain, toggle] = useState(true);
  const [track, chooseTrack] = useState(layouts[0]);

  const { state, log, handle } = viewer;
  const [last, record] = useState("viewer.getState()");
  const ready = !!state?.cameraReady;
  const mode = state?.cameraMode;
  const flight = ready && state.flightAvailable;
  const running = mode === "flight",
    paused = mode === "paused";
  function run(code: string, action: () => unknown) {
    action();
    record("viewer." + code);
  }
  return (
    <main className="portal-width lab-main">
      <header>
        <h1>API explorer</h1>
        <a className="lab-button" href="/docs#events">
          Event reference <ArrowRight size={16} />
        </a>
      </header>
      <div className="lab-layout explorer-layout">
        <aside className="lab-form">
          <LayoutPicker
            layout={track}
            choose={(next) => {
              const viewer = handle.current;
              if (!viewer) return;
              record("await viewer.setSource(snapshot)");
              void viewer
                .setSource(sampleSnapshot(next.design))
                .then((changed) => {
                  if (changed) chooseTrack(next);
                })
                .catch(() => record("Track load failed"));
            }}
          />
          <h3>View</h3>
          <div className="lab-tabs">
            {(["2d", "3d"] as const).map((view) => (
              <button
                key={view}
                aria-pressed={state?.view === view}
                disabled={view === "3d" && !state?.available3D}
                onClick={() =>
                  run('update({ view: "' + view + '" })', () =>
                    handle.current?.update({ view })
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
              disabled={!ready}
              value={state?.scene ?? "alkmaar"}
              onChange={(e) => {
                const scene3D = viewerScenes.find((s) => s === e.target.value);
                run('update({ scene3D: "' + scene3D + '" })', () =>
                  handle.current?.update({ scene3D })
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
                  handle.current?.update({ showRaceLineCurtain: !curtain })
                );
                toggle(!curtain);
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
              const method =
                mode === "rotate" ? "stopRotation" : "startRotation";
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
            Seek · {Math.round((state?.progress ?? 0) * 100)}%
            <input
              type="range"
              min="0"
              max="1"
              step=".001"
              disabled={!flight}
              value={state?.progress ?? 0}
              onChange={(e) => {
                const p = e.target.valueAsNumber;
                run("flight.seek(" + p + ")", () =>
                  handle.current?.flight.seek(p)
                );
              }}
            />
          </label>
        </aside>
        <div className="lab-output">
          <Screen
            host={viewer.host}
            error={viewer.error}
            state={viewer.state}
          />
          <Code value={last} />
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
        </div>
      </div>
    </main>
  );
}
