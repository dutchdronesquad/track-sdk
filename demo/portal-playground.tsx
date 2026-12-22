import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Download } from "lucide-react";
import { downloadSample, sampleSnapshot } from "./examples";
import {
  layouts,
  startingOptions,
  narrowCamera,
  wideCamera,
  readPlayground,
  playgroundPath,
  snippets,
  displayOptions,
} from "./portal-model";
import { Code, Screen, CopyButton, useViewer } from "./portal-viewer";
import { LayoutPicker, Settings, useNarrow } from "./portal-settings";
import { Explorer, Inspector } from "./portal-explorer";
import "./playground.css";

const buttonExample = `// Add after mountTrack in the JavaScript example.
const button = document.createElement("button");
document.querySelector("#track").after(button);
function sync(state) {
  button.disabled = !state.cameraReady || !state.flightAvailable;
  button.textContent = state.cameraMode === "flight" ? "Pause"
    : state.cameraMode === "paused" ? "Resume" : "Play";
}
button.onclick = () => {
  const mode = viewer.getState().cameraMode;
  if (mode === "flight") viewer.flight.pause();
  else if (mode === "paused") viewer.flight.resume();
  else viewer.flight.play();
};
sync(viewer.getState());
const off = viewer.on("statechange", sync);
// Before destroying the viewer, call off() and button.remove().`;

export function Playground({
  startWithControls = false,
}: {
  startWithControls?: boolean;
}) {
  const [initial] = useState(() => readPlayground(location.search));
  const [controls, showControls] = useState(
    startWithControls ||
      new URLSearchParams(location.search).get("tab") === "controls"
  );
  const [last, record] = useState("viewer.getState()");
  const [layout, choose] = useState(initial.layout);
  const [options, set] = useState(initial.options);
  const [format, select] =
    useState<keyof ReturnType<typeof snippets>>("JavaScript");
  const [phone, resize] = useState(
    () => new URLSearchParams(location.search).get("width") === "mobile"
  );
  const [invalid, warn] = useState(initial.invalid);
  const [revision, reset] = useState(0);
  const narrow = useNarrow();
  const display = useMemo(
    () => ({
      ...options,
      camera3D:
        options.camera3D ?? (phone || narrow ? narrowCamera : wideCamera),
    }),
    [options, phone, narrow]
  );
  const path =
    playgroundPath(layout.id, options) +
    (phone ? "&width=mobile" : "") +
    (controls ? "&tab=controls" : "");
  useEffect(() => {
    history.replaceState(history.state, "", path);
  }, [path]);
  const source = useMemo(() => sampleSnapshot(layout.design), [layout]);
  const settings = useMemo(
    () => ({
      ...display,
      source,
      onSceneChange: (scene3D: typeof options.scene3D) =>
        set((prev) => ({ ...prev, scene3D })),
    }),
    [source, display]
  );
  const viewer = useViewer(settings, true, revision);
  const code = useMemo(() => snippets(displayOptions(display)), [display]);
  const change = (patch: typeof options) => set({ ...options, ...patch });
  return (
    <main className="portal-width lab-main playground">
      <header>
        <h1>Playground</h1>
        <div className="lab-tabs" role="group" aria-label="Playground mode">
          <button aria-pressed={!controls} onClick={() => showControls(false)}>
            Configure
          </button>
          <button aria-pressed={controls} onClick={() => showControls(true)}>
            Controls
          </button>
        </div>
        <div className="lab-actions">
          <button
            className="lab-button"
            onClick={() => {
              choose(layouts[0]);
              set(startingOptions);
              reset((n) => n + 1);
              warn(false);
              resize(false);
              record("viewer.getState()");
              select("JavaScript");
            }}
          >
            <RotateCcw size={15} /> Reset
          </button>
          <CopyButton label="Copy link" text={location.origin + path} />
        </div>
      </header>
      {invalid && (
        <p role="alert">
          This link had invalid options. Showing the default settings.
        </p>
      )}
      <div className={controls ? "lab-layout with-controls" : "lab-layout"}>
        <aside className="lab-form">
          <LayoutPicker
            layout={layout}
            choose={(next) => {
              choose(next);
              record("viewer.getState()");
            }}
          />
          {controls ? (
            <Explorer
              viewer={viewer}
              options={options}
              change={change}
              record={record}
            />
          ) : (
            <Settings options={options} change={change} />
          )}
        </aside>
        <div className="lab-output">
          <div className="lab-between">
            <strong>{controls ? "API explorer" : "Live preview"}</strong>
            <div className="lab-tabs">
              {["Full width", "Mobile"].map((item, i) => (
                <button
                  key={item}
                  aria-pressed={phone === !!i}
                  onClick={() => resize(!!i)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div
            className={
              phone ? "playground-stage phone-preview" : "playground-stage"
            }
          >
            <div className="course-gate">
              <Screen
                host={viewer.host}
                error={viewer.error}
                state={viewer.state}
              />
            </div>
          </div>
          {controls ? (
            <>
              <Code value={last} />
              <Inspector viewer={viewer} />
              <details>
                <summary>Copy a play and pause button</summary>
                <Code value={buttonExample} />
              </details>
            </>
          ) : (
            <>
              <div className="lab-between">
                <h2>Integration code</h2>
                <button
                  className="lab-button"
                  onClick={() => downloadSample(layout.design)}
                >
                  <Download size={15} />
                  Sample JSON
                </button>
              </div>
              <div className="lab-tabs">
                {(Object.keys(code) as (keyof typeof code)[]).map((k) => (
                  <button
                    key={k}
                    aria-pressed={format === k}
                    onClick={() => select(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <p>
                {format === "JSON"
                  ? "Save these display options with your track."
                  : "Serve track.snapshot.json next to your page."}{" "}
                <a href="/docs#events">SDK preview setup</a>
              </p>
              <Code value={code[format]} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
