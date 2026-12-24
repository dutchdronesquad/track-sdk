import { HeaderIcon } from "./header-icon";
import { Pause, ChevronDown } from "lucide-react";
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
  if (!options.flight) return "Enable flight in Configure.";
  if (!state.cameraReady) return "Preparing the camera…";
  return state.flightAvailable
    ? ""
    : "No playable race line. Explore the overview or choose Flight circuit.";
}

type Props = { viewer: Viewer; options: PresentationOptions };
function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}
function invoke(viewer: Viewer, code: string, action: () => unknown) {
  if (!viewer.handle.current) return;
  action();
  viewer.command("viewer." + code);
}
function play(viewer: Viewer) {
  invoke(viewer, "flight.play()", () => viewer.handle.current?.flight.play());
}
function pause(viewer: Viewer) {
  invoke(viewer, "flight.pause()", () => viewer.handle.current?.flight.pause());
}
export function Playback({ viewer, options }: Props) {
  const { state } = viewer;
  const duration = state?.durationSeconds ?? 0,
    progress = duration ? (state?.timeSeconds ?? 0) / duration : 0;
  const running = state?.cameraMode === "flight";
  const hint = playbackHint(viewer, options);
  return (
    <>
      <div className="pg-playback">
        <button
          disabled={!!hint}
          onClick={() => (running ? pause(viewer) : play(viewer))}
        >
          {running ? <Pause size={15} /> : <HeaderIcon name="play" size={14} />}
          {running ? "Pause" : "Play"}
        </button>
        <div className="pg-timeline">
          <span style={{ width: progress * 100 + "%" }} />
          <input
            aria-label="Lap position"
            type="range"
            min="0"
            max="1"
            step=".001"
            value={progress}
            disabled={!!hint}
            onChange={(event) => {
              const p = event.target.valueAsNumber;
              invoke(
                viewer,
                "flight.seek(" + (p * duration).toFixed(2) + ")",
                () => viewer.handle.current?.flight.seek(p * duration)
              );
            }}
          />
        </div>
        <code>
          {clock(progress * duration)} / {clock(duration)}
        </code>
      </div>
      {hint && (
        <p className="playback-hint" role="status">
          {hint}
        </p>
      )}
    </>
  );
}
export function Explorer({
  viewer,
  options,
  change,
}: Props & { change: (patch: PresentationOptions) => void }) {
  const { state, handle } = viewer;
  const mode = state?.cameraMode,
    ready = !!state?.cameraReady;
  const running = mode === "flight",
    paused = mode === "paused";
  const transparent = options.presentation === "transparent";
  const flight = !playbackHint(viewer, options);
  const pose = mode === "top" ? "fit" : "top";
  const rotate = mode !== "rotate";
  function command(
    label: string,
    code: string,
    enabled: boolean,
    action: () => unknown
  ) {
    return (
      <button
        key={label}
        aria-label={label}
        disabled={!enabled}
        onClick={action}
      >
        {label === "Reset camera" ? "Reset" : label}
        <code aria-hidden>{code}</code>
      </button>
    );
  }
  const rows = {
    view: state?.view,
    available3D: state?.available3D,
    scene: state?.scene,
    cameraReady: state?.cameraReady,
    cameraMode: mode,
    flightAvailable: state?.flightAvailable,
    timeSeconds: state?.timeSeconds?.toFixed(2),
    durationSeconds: state?.durationSeconds?.toFixed(1),
  };
  return (
    <>
      <div className="pg-title">
        <h3>Commands</h3>
        <small>Preview build</small>
      </div>
      <div className="pg-commands">
        Flight
        {command("Play", "flight.play()", flight && !running, () =>
          play(viewer)
        )}
        {command("Pause", "flight.pause()", flight && running, () =>
          pause(viewer)
        )}
        {command("Stop", "flight.stop()", flight && (paused || running), () =>
          invoke(viewer, "flight.stop()", () => handle.current?.flight.stop())
        )}
      </div>
      <div className="pg-commands">
        Camera
        {command(
          mode === "top" ? "Orbit view" : "Top view",
          "camera." + pose + "()",
          ready,
          () =>
            invoke(viewer, "camera." + pose + "()", () =>
              handle.current?.camera[pose]()
            )
        )}
        {command("Reset camera", "camera.fit()", ready, () =>
          invoke(viewer, "camera.fit()", () => handle.current?.camera.fit())
        )}
        {command(
          mode === "rotate" ? "Stop rotation" : "Rotate",
          "camera.rotate(" + rotate + ")",
          ready,
          () =>
            invoke(viewer, "camera.rotate(" + rotate + ")", () =>
              handle.current?.camera.rotate(rotate)
            )
        )}
      </div>
      <div className="pg-commands">
        View
        {(["2d", "3d"] as const).map((view) => {
          const code = 'setView("' + view + '")';
          return command(
            view.toUpperCase(),
            code,
            view === "2d" || !!state?.available3D,
            () => invoke(viewer, code, () => handle.current?.setView(view))
          );
        })}
      </div>
      <section className="pg-state">
        <h3>State now</h3>
        {Object.entries(rows).map(([name, value]) => (
          <div key={name}>
            <span>{name}</span>
            <code>
              {value === undefined
                ? "—"
                : name === "timeSeconds" || name === "durationSeconds"
                  ? value
                  : JSON.stringify(value)}
            </code>
          </div>
        ))}
      </section>
      <details>
        <summary>
          Scene and layers
          <ChevronDown size={18} />
        </summary>
        <label>
          Scene
          <select
            disabled={!ready || transparent}
            value={state?.scene ?? options.scene3D ?? "auto"}
            onChange={(e) => {
              const scene3D = viewerScenes.find((s) => s === e.target.value);
              invoke(viewer, 'update({ scene3D: "' + scene3D + '" })', () =>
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
        <label className="pg-toggle">
          Race line curtain
          <input
            type="checkbox"
            checked={options.showRaceLineCurtain ?? !transparent}
            disabled={!ready || running || paused}
            onChange={(e) => {
              const showRaceLineCurtain = e.target.checked;
              invoke(
                viewer,
                "update({ showRaceLineCurtain: " + showRaceLineCurtain + " })",
                () => change({ showRaceLineCurtain })
              );
            }}
          />
        </label>
        <a href="/docs/events">Event reference →</a>
      </details>
    </>
  );
}
export function Events({ viewer }: { viewer: Viewer }) {
  return (
    <section className="pg-events">
      <div>
        <strong>Events</strong>
        <button onClick={viewer.clear}>Clear</button>
      </div>
      {viewer.log.map(({ time, name, value }, i) => (
        <div key={i}>
          <time>
            {clock(time)}.{Math.floor(time * 10) % 10}
          </time>
          <span className={name === "command" ? "command" : ""}>{name}</span>
          <code>{value}</code>
        </div>
      ))}
      {!viewer.log.length && <p>Waiting for an action…</p>}
    </section>
  );
}
