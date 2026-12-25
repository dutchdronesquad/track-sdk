import { HeaderIcon } from "./header-icon";
import { Pause } from "lucide-react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import type { useViewer } from "./portal-viewer";

export type Viewer = ReturnType<typeof useViewer>;

export function playbackHint(
  { state, error }: Viewer,
  options: PresentationOptions
) {
  if (error) return error;
  if (!state) return "Loading the viewer…";
  if (!state.available3D) return "3D is unavailable. The map still works.";
  if (options.presentation === "transparent")
    return "Select a framed preset in Settings to fly.";
  if (state.view === "2d") return "Switch to 3D to fly.";
  if (!options.flight) return "Enable flight in Settings.";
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
          {running
            ? "Pause"
            : state?.cameraMode === "paused"
              ? "Resume"
              : "Play"}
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
export function Explorer({ viewer, options }: Props) {
  const { state, handle } = viewer;
  const mode = state?.cameraMode,
    ready = !!state?.cameraReady;
  const running = mode === "flight",
    paused = mode === "paused";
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
        {label}
        <code aria-hidden>{code}</code>
      </button>
    );
  }
  const rows = {
    cameraMode: mode,
    timeSeconds: state?.timeSeconds?.toFixed(2),
    durationSeconds: state?.durationSeconds?.toFixed(1),
    flightAvailable: state?.flightAvailable,
    cameraReady: state?.cameraReady,
    available3D: state?.available3D,
    view: state?.view,
    scene: state?.scene,
  };
  return (
    <>
      <h2>Commands</h2>
      <div className="pg-commands" role="group" aria-label="Flight">
        <code>viewer.flight</code>
        {command("Play", "play()", flight && !running, () => play(viewer))}
        {command("Pause", "pause()", flight && running, () => pause(viewer))}
        {command("Stop", "stop()", flight && (paused || running), () =>
          invoke(viewer, "flight.stop()", () => handle.current?.flight.stop())
        )}
      </div>
      <div className="pg-commands" role="group" aria-label="Camera">
        <code>viewer.camera</code>
        {command(
          mode === "top" ? "Orbit view" : "Top view",
          pose + "()",
          ready,
          () =>
            invoke(viewer, "camera." + pose + "()", () =>
              handle.current?.camera[pose]()
            )
        )}
        {command("Fit", "fit()", ready, () =>
          invoke(viewer, "camera.fit()", () => handle.current?.camera.fit())
        )}
        {command(
          rotate ? "Rotate" : "Stop rotation",
          "rotate(" + rotate + ")",
          ready,
          () =>
            invoke(viewer, "camera.rotate(" + rotate + ")", () =>
              handle.current?.camera.rotate(rotate)
            )
        )}
      </div>
      <div className="pg-commands" role="group" aria-label="View">
        <code>viewer</code>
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
        <h2>State now</h2>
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
      <a href="/docs/events">Events and state in the docs</a>
    </>
  );
}
export function Events({ viewer }: { viewer: Viewer }) {
  return (
    <section className="pg-events" aria-label="Event log">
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
