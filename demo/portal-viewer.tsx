import { useEffect, useRef, useState } from "react";
import {
  mountTrack,
  type MountedTrack,
  type ViewerState,
  type ViewerEvent,
  type MountTrackOptions,
} from "@trackdraw/viewer";
import { HeaderIcon } from "./header-icon";
import { Copy, Check } from "lucide-react";

export function CopyButton({
  text,
  label = "Copy code",
  share = false,
  icon,
}: {
  text: string;
  label?: string;
  share?: boolean;
  icon?: React.ReactNode;
}) {
  const [result, set] = useState("");
  useEffect(() => {
    if (result) {
      const timer = setTimeout(() => set(""), 2200);
      return () => clearTimeout(timer);
    }
  }, [result]);
  return (
    <button
      className="lab-button"
      aria-label={share ? result || label : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set(share ? "Copy the address bar URL" : "Select text to copy");
        }
      }}
    >
      {result === "Copied" ? (
        <Check size={15} />
      ) : share ? (
        <HeaderIcon name="share" size={16} />
      ) : (
        (icon ?? <Copy size={15} />)
      )}
      {share ? (
        <span className={result ? "pg-feedback" : undefined} aria-live="polite">
          {result || label}
        </span>
      ) : (
        result || label
      )}
    </button>
  );
}
export function Code({ value }: { value: string }) {
  return (
    <div className="lab-code">
      <CopyButton text={value} />
      <pre>
        <code>{value}</code>
      </pre>
    </div>
  );
}

const events: ViewerEvent[] = [
  "viewchange",
  "scenechange",
  "camerachange",
  "flightstart",
  "flightpause",
  "flightresume",
  "flightstop",
  "flightend",
  "flightprogress",
];
export function useViewer(
  options: MountTrackOptions,
  inspect = false,
  revision = 0
) {
  const latest = useRef(options);
  // The explorer applies scenes through update() to retain the event log.
  // Controlled view switches update in place so the explorer keeps its log.
  const initialViewKey =
    options.view === undefined ? options.initialView : undefined;
  const sceneKey = inspect ? undefined : options.scene3D;
  const cameraKey = JSON.stringify(options.camera3D);
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<MountedTrack | null>(null);
  const [state, setState] = useState<ViewerState>();
  const [error, setError] = useState("");
  const [log, setLog] = useState<
    { time: number; name: string; value: string }[]
  >([]);
  function record(name: string, value: string, snapshot?: ViewerState) {
    const time = (snapshot?.progress ?? 0) * (snapshot?.durationSeconds ?? 0);
    setLog((prev) =>
      [
        { time, name, value },
        ...(name === "flightprogress" && prev[0]?.name === name
          ? prev.slice(1)
          : prev),
      ].slice(0, 20)
    );
  }
  useEffect(() => {
    latest.current = options;
    const { source: _source, signal: _signal, ...display } = options;
    handle.current?.update(display);
  }, [options]);
  useEffect(() => {
    const abort = new AbortController();

    void mountTrack(host.current!, { ...latest.current, signal: abort.signal })
      .then((viewer) => {
        if (abort.signal.aborted) {
          viewer.destroy();
          return;
        }
        setError("");
        setLog([]);
        handle.current = viewer;
        const { source: _source, signal: _signal, ...display } = latest.current;
        viewer.update(display);
        setState(viewer.getState());
        viewer.on("statechange", setState);
        if (inspect)
          for (const event of events)
            viewer.on(event, (next) => {
              record(
                event,
                event === "flightprogress"
                  ? Math.round(next.progress * 100) + "%"
                  : event === "viewchange"
                    ? next.view
                    : event === "scenechange"
                      ? next.scene
                      : next.cameraMode,
                next
              );
            });
      })
      .catch(() => {
        if (!abort.signal.aborted) setError("This track could not be loaded.");
      });
    return () => {
      abort.abort();
      const last = handle.current;
      handle.current = null;
      if (last) queueMicrotask(() => last.destroy());
    };
  }, [options.source, initialViewKey, sceneKey, cameraKey, inspect, revision]);
  return {
    host,
    handle,
    state,
    error,
    log,
    command: (value: string) =>
      record("command", value, handle.current?.getState()),
    clear: () => setLog([]),
  };
}

export function Screen({
  host,
  error,
  state,
  poster,
  onPosterDismiss,
}: { poster?: string; onPosterDismiss?: () => void } & Pick<
  ReturnType<typeof useViewer>,
  "host" | "error" | "state"
>) {
  const [active, activate] = useState(false);
  const showPoster =
    poster &&
    !active &&
    !error &&
    (!state ||
      (state.available3D &&
        state.view === "3d" &&
        state.cameraMode !== "flight"));
  function interact() {
    if (onPosterDismiss) onPosterDismiss();
    else activate(true);
  }
  return (
    <div
      className="lab-screen"
      onPointerMove={showPoster && onPosterDismiss ? interact : undefined}
      onPointerDown={showPoster ? interact : undefined}
      onWheelCapture={showPoster ? interact : undefined}
      onFocus={showPoster ? interact : undefined}
    >
      <div className="viewer-mount" ref={host} />
      {showPoster && <img className="viewer-poster" src={poster} alt="" />}
      {error ? (
        <p role="alert">{error}</p>
      ) : state && !state.available3D ? (
        <small>2D preview · WebGL 2 unavailable or starting</small>
      ) : null}
    </div>
  );
}
