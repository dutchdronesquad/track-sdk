import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Download } from "lucide-react";
import { downloadSample, sampleSnapshot } from "./examples";
import {
  layouts,
  narrowCamera,
  wideCamera,
  readPlayground,
  playgroundPath,
  snippets,
  displayOptions,
} from "./portal-model";
import { Code, Screen, CopyButton, useViewer } from "./portal-viewer";
import { LayoutPicker, Settings, useNarrow } from "./portal-settings";
import {
  presets,
  selectedPreset,
  changedSettings,
  type Preset,
} from "./playground-presets";
import { Explorer, Inspector, playbackHint } from "./portal-explorer";
import "./playground.css";

import { buttonExample } from "./control-examples";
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
  const [preset, pick] = useState(() =>
    initial.invalid
      ? presets[0]
      : selectedPreset(location.search, initial.options)
  );
  const edits = changedSettings(options, preset.options);
  const transparent = options.presentation === "transparent";
  const [format, select] =
    useState<keyof ReturnType<typeof snippets>>("JavaScript");
  const [phone, resize] = useState(
    () => new URLSearchParams(location.search).get("width") === "mobile"
  );
  const [invalid, warn] = useState(initial.invalid);
  const [revision, reset] = useState(0);
  const narrow = useNarrow();
  const display = useMemo(
    () =>
      transparent
        ? options
        : {
            ...options,
            camera3D:
              options.camera3D ?? (phone || narrow ? narrowCamera : wideCamera),
          },
    [options, phone, narrow, transparent]
  );
  const path =
    playgroundPath(layout.id, options) +
    "&preset=" +
    preset.id +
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
      view:
        display.initialView ??
        (display.presentation === "transparent"
          ? ("3d" as const)
          : ("2d" as const)),
      onViewChange: (initialView: "2d" | "3d") =>
        set((prev) => ({ ...prev, initialView })),
      onSceneChange: (scene3D: typeof options.scene3D) =>
        set((prev) => ({ ...prev, scene3D })),
    }),
    [source, display]
  );
  const viewer = useViewer(settings, true, revision);
  const code = useMemo(() => snippets(displayOptions(display)), [display]);
  function apply(next: Preset) {
    pick(next);
    set(next.options);
    reset((n) => n + 1);
    warn(false);
    record("viewer.getState()");
  }
  const hint = options.flyThrough ? playbackHint(viewer, options) : "";
  const change = (patch: typeof options) => set({ ...options, ...patch });
  const trackPicker = (
    <LayoutPicker
      layout={layout}
      choose={(next) => {
        choose(next);
        record("viewer.getState()");
      }}
    />
  );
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
        {!narrow && trackPicker}
        <div className="lab-actions">
          <button
            className="lab-button"
            onClick={() => {
              choose(layouts[0]);
              apply(presets[0]);
              resize(false);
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
          {narrow && trackPicker}
          {controls ? (
            <Explorer
              viewer={viewer}
              options={options}
              change={change}
              record={record}
            />
          ) : (
            <>
              <div className="preset-picker">
                <h3 id="presets">Start from a preset</h3>
                <div role="group" aria-labelledby="presets">
                  {presets.map((item) => (
                    <button
                      type="button"
                      className="lab-button"
                      key={item.id}
                      aria-pressed={preset === item}
                      onClick={() => apply(item)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
                <p role="status">
                  {preset.description}{" "}
                  <strong>
                    {edits ? "Customised · " : ""}
                    {edits} {edits === 1 ? "setting" : "settings"} changed.
                  </strong>
                </p>
                <p>
                  Reset restores Interactive on Flight circuit at full width
                  with JavaScript selected.
                </p>
              </div>
              <Settings options={options} change={change} />
            </>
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
            <div
              className={
                transparent ? "course-gate checkerboard" : "course-gate"
              }
            >
              <Screen
                host={viewer.host}
                error={viewer.error}
                state={viewer.state}
              />
            </div>
          </div>
          {!controls && hint && (
            <p role="status" className="playback-hint">
              {hint}
            </p>
          )}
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
                <a href="/docs/events#events">SDK preview setup</a>
              </p>
              <Code value={code[format]} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
