import { useEffect, useMemo, useState } from "react";
import { HeaderIcon } from "./header-icon";
import { Download, ChevronDown } from "lucide-react";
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
import { Screen, CopyButton, useViewer } from "./portal-viewer";
import { LayoutPicker, useNarrow } from "./portal-settings";
import { presets, selectedPreset, type Preset } from "./playground-presets";
import { Explorer, Events, Playback, playbackHint } from "./portal-explorer";
import "./playground.css";

import { PlaygroundOptions } from "./playground-options";
import { PlaygroundCode, PreviewNotice } from "./playground-code";
function defaults() {
  const dark =
    getComputedStyle(document.documentElement).colorScheme === "dark";
  return {
    layout: layouts.find((l) => l.id === "harbour")!,
    options: {
      ...startingOptions,
      scene3D: dark ? ("hall" as const) : ("daylight" as const),
      theme: dark ? ("dark" as const) : ("light" as const),
    },
    invalid: false,
  };
}
export function Playground({
  startWithControls = false,
}: {
  startWithControls?: boolean;
}) {
  const [initial] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.has("options") || query.has("track")
      ? readPlayground(location.search)
      : defaults();
  });
  const [controls, showControls] = useState(
    startWithControls ||
      new URLSearchParams(location.search).get("tab") === "controls"
  );

  const [layout, choose] = useState(initial.layout);
  const [options, set] = useState(initial.options);
  const [preset, pick] = useState(() =>
    initial.invalid
      ? presets[0]
      : selectedPreset(location.search, initial.options)
  );

  const transparent = options.presentation === "transparent";
  const [format, select] =
    useState<keyof ReturnType<typeof snippets>>("JavaScript");
  const [width, resize] = useState(() => {
    const value = new URLSearchParams(location.search).get("width");
    return value === "mobile" || value === "desktop" ? value : "fit";
  });
  const phone = width === "mobile";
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
              options.camera3D ??
              (layout.id === "harbour"
                ? ({
                    position: phone || narrow ? [23, 41, 54] : [23, 32, 48],
                    target: [23, 0, 16.5],
                  } as typeof wideCamera)
                : phone || narrow
                  ? narrowCamera
                  : wideCamera),
          },
    [options, phone, narrow, transparent, layout.id]
  );
  const path =
    playgroundPath(layout.id, options) +
    "&preset=" +
    preset.id +
    (width === "fit" ? "" : "&width=" + width) +
    (controls ? "&tab=controls" : "");
  useEffect(() => {
    history.replaceState(history.state, "", path);
  }, [path]);
  const source = useMemo(() => sampleSnapshot(layout.design), [layout]);
  const settings = useMemo(
    () => ({
      ...display,
      // Controls supplies its own transport and view buttons for the same session.
      ...(controls && !transparent
        ? {
            showViewControls: false,
            showCameraControls: false,
            showScenePicker: false,
            flyThrough: display.flyThrough && {
              ...display.flyThrough,
              showControls: false,
            },
          }
        : {}),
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
    [source, display, controls, transparent]
  );
  const viewer = useViewer(settings, true, revision);

  function apply(next: Preset, settings = next.options) {
    pick(next);
    set(settings);
    reset((n) => n + 1);
    warn(false);
  }
  const hint = options.flyThrough ? playbackHint(viewer, options) : "";
  const change = (patch: typeof options) => set({ ...options, ...patch });
  const trackPicker = (
    <div className="pg-track">
      <LayoutPicker layout={layout} choose={choose} />
      <ChevronDown size={narrow ? 16 : 15} aria-hidden />
    </div>
  );
  const visibleOptions = useMemo(() => displayOptions(display), [display]);
  const inspector = { viewer, options, change };
  return (
    <main className={controls ? "playground pg-controls" : "playground"}>
      <h1 className="visually-hidden">Playground</h1>
      <header>
        <div
          className="pg-segments pg-mode"
          role="group"
          aria-label="Playground mode"
        >
          <button aria-pressed={!controls} onClick={() => showControls(false)}>
            Configure
          </button>
          <button aria-pressed={controls} onClick={() => showControls(true)}>
            Controls
          </button>
        </div>
        {!narrow && trackPicker}
        {!narrow && (
          <div className="pg-segments" role="group" aria-label="Preview width">
            {(["fit", "desktop", "mobile"] as const).map((size, i) => (
              <button
                key={size}
                aria-pressed={width === size}
                onClick={() => resize(size)}
              >
                {["Fit", "Desktop", "Phone"][i]}
              </button>
            ))}
          </div>
        )}
        <button
          className="pg-reset"
          aria-label="Reset"
          title="Restore Harbour Loop, Interactive settings and JavaScript at full width"
          onClick={() => {
            const fresh = defaults();
            choose(fresh.layout);
            apply(presets[0], fresh.options);
            resize("fit");
            select("JavaScript");
          }}
        >
          <HeaderIcon name="reset" size={16} />
          <span>Reset</span>
        </button>
        <CopyButton share label="Share" text={location.origin + path} />
      </header>
      {invalid && (
        <p role="alert">
          This link had invalid options. Showing the default settings.
        </p>
      )}
      <div className="pg-layout">
        <div className="pg-output">
          <div
            className={
              "pg-stage " +
              (narrow ? "fit" : width) +
              (transparent ? " checkerboard" : "")
            }
          >
            <Screen
              host={viewer.host}
              error={viewer.error}
              state={viewer.state}
            />
          </div>
          {controls ? (
            <Playback {...inspector} />
          ) : (
            hint && (
              <p role="status" className="playback-hint">
                {hint}
              </p>
            )
          )}
          <div className="pg-bottom">
            <PlaygroundCode
              controls={controls}
              narrow={narrow}
              options={visibleOptions}
              format={format}
              select={select}
              change={change}
            />
            {controls && !narrow && <Events viewer={viewer} />}
          </div>
        </div>
        <aside className={controls ? "pg-inspector" : "pg-settings"}>
          {narrow && !controls && (
            <section>
              <h3>Track</h3>
              {trackPicker}
            </section>
          )}
          {controls ? (
            <Explorer {...inspector} />
          ) : (
            <PlaygroundOptions
              options={options}
              preset={preset}
              apply={apply}
              change={change}
              narrow={narrow}
            />
          )}
          {narrow && controls && (
            <>
              <Events viewer={viewer} />
              {trackPicker}
            </>
          )}
          {narrow && !controls && (
            <PreviewNotice options={visibleOptions} change={change} />
          )}
          <div className="pg-tools">
            <button onClick={() => downloadSample(layout.design)}>
              <Download size={15} /> Sample JSON
            </button>
            <a href="/docs/events#events">SDK preview setup</a>
            <p>
              Serve track.snapshot.json next to your page. Reset restores
              Harbour Loop and the starting settings.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
