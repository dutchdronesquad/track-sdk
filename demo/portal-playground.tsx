import { useEffect, useMemo, useState } from "react";
import { HeaderIcon } from "./header-icon";
import { Download } from "lucide-react";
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
import { useNarrow } from "./portal-settings";
import { presets, selectedPreset, type Preset } from "./playground-presets";
import { Explorer, Events, Playback, playbackHint } from "./portal-explorer";
import "./playground.css";

import { PlaygroundOptions } from "./playground-options";
import { PlaygroundCode, PreviewNotice } from "./playground-code";
import { TrackPicker, useLocalTrack } from "./playground-tracks";

import liveLight from "./assets/portal/live-light.webp";
import liveDark from "./assets/portal/live-dark.webp";
import pglight from "./assets/portal/pg-light.webp";
import pgdark from "./assets/portal/pg-dark.webp";
import pgmlight from "./assets/portal/pgm-light.webp";
import pgmdark from "./assets/portal/pgm-dark.webp";
import flylight from "./assets/portal/fly-light.webp";
import flydark from "./assets/portal/fly-dark.webp";
import flymlight from "./assets/portal/flym-light.webp";
import flymdark from "./assets/portal/flym-dark.webp";
const pictures: Record<string, string> = {
  "pg-light": pglight,
  "pg-dark": pgdark,
  "pgm-light": pgmlight,
  "pgm-dark": pgmdark,
  "fly-light": flylight,
  "fly-dark": flydark,
  "flym-light": flymlight,
  "flym-dark": flymdark,
};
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

  const local = useLocalTrack();

  const [preview, setPreview] = useState(
    () => !location.search || location.search === "?tab=controls"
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
      transparent || local.file || layout.id === "club"
        ? options
        : {
            ...options,
            camera3D:
              options.camera3D ??
              (layout.id === "harbour" || layout.id === "no-line"
                ? ({
                    position: phone || narrow ? [23, 41, 54] : [23, 32, 48],
                    target: [23, 0, 16.5],
                  } as typeof wideCamera)
                : phone || narrow
                  ? narrowCamera
                  : wideCamera),
          },
    [local.file, options, phone, narrow, transparent, layout.id]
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
  const source = useMemo(
    () => local.file ?? sampleSnapshot(layout.design),
    [layout, local.file]
  );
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
  const session = useViewer(settings, true, revision);
  const { state, handle, error } = session;
  const [engaged, engage] = useState(false);
  const poster =
    !engaged &&
    preview &&
    (!local.file || (local.breakwater && !narrow && !controls)) &&
    !error &&
    (!state || state.available3D);
  const picture =
    (controls ? "fly" : "pg") +
    (narrow ? "m" : "") +
    "-" +
    (options.theme === "dark" ? "dark" : "light");
  const flightPreview =
    poster && controls && state?.cameraReady && state.flightAvailable;
  useEffect(() => {
    if (!flightPreview) return;
    const flight = handle.current?.flight;
    flight?.play();
    flight?.seek(0.18);
    flight?.pause();
  }, [flightPreview, handle]);
  // Summarize the initial play/seek/pause sequence using the mounted viewer's state.
  const time = (state?.progress ?? 0) * (state?.durationSeconds ?? 0);
  const log =
    flightPreview && state.cameraMode === "paused"
      ? [
          { time, name: "command", value: "viewer.flight.pause()" },
          {
            time,
            name: "flightpause",
            value: 'cameraMode: "' + state.cameraMode + '"',
          },
          {
            time,
            name: "statechange",
            value: "progress: " + state.progress.toFixed(2),
          },
          {
            time: 0,
            name: "flightstart",
            value: "durationSeconds: " + state.durationSeconds.toFixed(1),
          },
          { time: 0, name: "command", value: "viewer.flight.play()" },
        ]
      : session.log;
  const viewer = {
    ...session,
    log,
    command: (value: string) => {
      setPreview(false);
      session.command(value);
    },
    clear: () => {
      setPreview(false);
      session.clear();
    },
  };

  function apply(next: Preset, settings = next.options) {
    setPreview(false);
    pick(next);
    set(settings);
    reset((n) => n + 1);
    warn(false);
  }
  const hint = options.flyThrough ? playbackHint(viewer, options) : "";
  const change = (patch: typeof options) => {
    setPreview(false);
    set({ ...options, ...patch });
  };
  const trackPicker = (
    <TrackPicker
      layout={layout}
      local={local}
      narrow={narrow}
      choose={(item) => {
        setPreview(false);
        choose(item);
      }}
    />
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
          <button
            aria-pressed={!controls}
            onClick={() => {
              if (flightPreview) handle.current?.flight.stop();
              showControls(false);
            }}
          >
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
                onClick={() => {
                  setPreview(false);
                  resize(size);
                }}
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
            local.clear();
            choose(fresh.layout);
            apply(presets[0], fresh.options);
            engage(false);
            setPreview(true);
            resize("fit");
            select("JavaScript");
          }}
        >
          <HeaderIcon name="reset" size={16} />
          <span>Reset</span>
        </button>
        <CopyButton
          share
          label={local.file ? "Share settings" : "Share"}
          text={location.origin + path}
        />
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
              (local.file && !controls ? "pg-local " : "") +
              (narrow ? "fit" : width) +
              (transparent ? " checkerboard" : "")
            }
          >
            <div
              onPointerMove={() => engage(true)}
              onPointerDown={() => engage(true)}
              onFocus={() => engage(true)}
              onWheel={() => engage(true)}
            >
              <Screen
                host={viewer.host}
                error={viewer.error}
                state={viewer.state}
              />
              {poster && (
                <img
                  className="pg-poster"
                  alt=""
                  src={
                    local.breakwater
                      ? options.theme === "dark"
                        ? liveDark
                        : liveLight
                      : pictures[picture]
                  }
                />
              )}
            </div>
            {!narrow && local.alert}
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
              local={local.file}
              initial={preview}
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
              initial={preview}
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
            <button
              onClick={() =>
                downloadSample(
                  layout.design,
                  preview ? "harbour.snapshot.json" : undefined
                )
              }
            >
              <Download size={15} /> Sample JSON
            </button>
            <a href="/docs/events#events">SDK preview setup</a>
            <p>
              Serve {preview ? "harbour.snapshot.json" : "track.snapshot.json"}{" "}
              next to your page. Reset restores Harbour Loop and the starting
              settings.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
