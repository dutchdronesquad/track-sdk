import { useEffect, useMemo, useState } from "react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { HeaderIcon } from "./header-icon";
import { sampleSnapshot } from "./examples";
import {
  layouts,
  narrowCamera,
  wideCamera,
  readPlayground,
  playgroundPath,
  displayOptions,
} from "./portal-model";
import { Screen, CopyButton, useViewer } from "./portal-viewer";
import { useNarrow } from "./portal-settings";
import {
  changedSettings,
  presets,
  selectedPreset,
  type Preset,
} from "./playground-presets";
import { Explorer, Playback, playbackHint } from "./portal-explorer";
import { PlaygroundOptions } from "./playground-options";
import { ControlsCode, PlaygroundCode, type Format } from "./playground-code";
import { sampleFile, TrackPicker, useLocalTrack } from "./playground-tracks";
import "./playground.css";

type Camera = NonNullable<PresentationOptions["camera3D"]>;
type Edit = {
  options: PresentationOptions;
  preset: Preset;
  label: string;
  setting?: string;
};
const siteTheme = () =>
  getComputedStyle(document.documentElement).colorScheme === "dark"
    ? "dark"
    : "light";
// Interactive opens in the scene that suits the site theme. Every preset keeps
// that theme, so the viewer matches the page until someone chooses otherwise.
function presetOptions(preset: Preset): PresentationOptions {
  const theme = siteTheme();
  return {
    ...preset.options,
    ...(preset.id === "interactive"
      ? { scene3D: theme === "dark" ? "hall" : "daylight" }
      : {}),
    theme,
  };
}
const apexCircuit = layouts.find((l) => l.id === "apex-circuit")!;
const apexCircuitCamera: Camera = {
  position: [23, 31, 46],
  target: [23, 0, 18],
};
const apexCircuitPhoneCamera: Camera = {
  position: [23, 41, 58],
  target: [23, 0, 18],
};
const round = (value: number) => Math.round(value * 10) / 10;
// The sample angles fill a viewer of about 5:4. Step back when it is taller, so
// the whole course stays in view on small windows and at phone width.
function frame({ position, target }: Camera, phone: boolean): Camera {
  const height = Math.max(560, innerHeight - 64) - 56;
  const panel = innerWidth >= 1800 ? 480 : innerWidth > 1100 ? 440 : 360;
  const aspect = phone
    ? 390 / Math.min(724, height - 32)
    : (innerWidth - panel) / height;
  const step = Math.max(1, 1.25 / aspect);
  return {
    position: position.map((value, i) =>
      Math.round(target[i] + (value - target[i]) * step)
    ) as Camera["position"],
    target,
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
      : {
          layout: apexCircuit,
          options: presetOptions(presets[0]),
          invalid: false,
        };
  });
  const [tab, open] = useState<"settings" | "controls" | "code">(() =>
    startWithControls ||
    new URLSearchParams(location.search).get("tab") === "controls"
      ? "controls"
      : "settings"
  );
  const controls = tab === "controls";
  const local = useLocalTrack();
  const [layout, choose] = useState(initial.layout);
  const [options, set] = useState(initial.options);
  const [preset, pick] = useState(() =>
    initial.invalid
      ? presets[0]
      : selectedPreset(location.search, initial.options)
  );
  const [edits, setEdits] = useState<Edit[]>([]);
  const last = edits.at(-1);
  // Saving the current angle must not reload a viewer that already shows it.
  const [saved, keep] = useState<{ camera: Camera; shown?: Camera }>();

  const transparent = options.presentation === "transparent";
  const [format, select] = useState<Format>("JavaScript");
  const [phone, setPhone] = useState(
    () => new URLSearchParams(location.search).get("width") === "mobile"
  );
  const [invalid, warn] = useState(initial.invalid);
  const [revision, reset] = useState(0);
  const narrow = useNarrow();
  const display = useMemo(() => {
    // Local files and the small indoor course use the viewer's own framing.
    if (options.camera3D || transparent || local.file || layout.id === "club")
      return options;
    const onApexCircuit =
      layout.id === "apex-circuit" || layout.id === "no-line";
    return {
      ...options,
      camera3D: narrow
        ? onApexCircuit
          ? apexCircuitPhoneCamera
          : narrowCamera
        : frame(onApexCircuit ? apexCircuitCamera : wideCamera!, phone),
    };
  }, [local.file, options, narrow, phone, transparent, layout.id]);
  const camera3D =
    saved && saved.camera === display.camera3D ? saved.shown : display.camera3D;
  const path =
    playgroundPath(layout.id, options) +
    "&preset=" +
    preset.id +
    (phone ? "&width=mobile" : "") +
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
      camera3D,
      // Controls supplies its own transport and view buttons for the same session.
      ...(controls && !transparent
        ? {
            showViewControls: false,
            controls: false as const,
            showScenePicker: false,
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
      onSceneChange: (scene3D: PresentationOptions["scene3D"]) =>
        set((prev) => ({ ...prev, scene3D })),
    }),
    [source, display, camera3D, controls, transparent]
  );
  const viewer = useViewer(settings, true, revision);
  const { state, handle } = viewer;

  function remember(label: string, setting?: string) {
    setEdits((prev) => {
      // One Undo takes back a whole drag on the speed slider.
      if (label === "Speed" && prev.at(-1)?.label === label) return prev;
      return [...prev.slice(-49), { options, preset, label, setting }];
    });
  }
  function change(patch: PresentationOptions, label: string) {
    remember(label, Object.keys(patch)[0]);
    set({ ...options, ...patch });
  }
  function apply(next: Preset) {
    remember("Preset");
    pick(next);
    set(presetOptions(next));
    reset((n) => n + 1);
    warn(false);
  }
  function undo() {
    if (!last) return;
    setEdits(edits.slice(0, -1));
    set(last.options);
    pick(last.preset);
    if (last.label === "Preset") reset((n) => n + 1);
  }
  function restart() {
    local.clear();
    choose(apexCircuit);
    pick(presets[0]);
    set(presetOptions(presets[0]));
    setEdits([]);
    keep(undefined);
    setPhone(false);
    select("JavaScript");
    reset((n) => n + 1);
    warn(false);
  }
  // A saved angle belongs to one track.
  function dropCamera() {
    const without = ({ camera3D: _, ...rest }: PresentationOptions) => rest;
    keep(undefined);
    set(without);
    setEdits((prev) =>
      prev
        .filter((edit) => edit.setting !== "camera3D")
        .map((edit) => ({ ...edit, options: without(edit.options) }))
    );
  }
  const canSave =
    state?.view === "3d" &&
    state.cameraReady &&
    state.cameraMode !== "flight" &&
    state.cameraMode !== "paused";
  function saveCamera() {
    const pose = handle.current?.camera.getPose();
    if (!pose) return;
    const camera: Camera = {
      position: pose.position.map(round) as Camera["position"],
      target: pose.target.map(round) as Camera["target"],
    };
    keep({ camera, shown: camera3D });
    change({ camera3D: camera }, "Camera angle");
  }
  const count = changedSettings(options, presetOptions(preset));
  const status = last
    ? last.label + " changed"
    : count
      ? `${count} ${count === 1 ? "setting" : "settings"} changed`
      : "";
  const hint = controls || options.flight ? playbackHint(viewer, options) : "";
  const visibleOptions = useMemo(() => {
    const { camera3D: camera, ...rest } = displayOptions(display);
    return camera ? { ...rest, camera3D: camera } : rest;
  }, [display]);
  const trackPicker = (
    <TrackPicker
      layout={layout}
      local={local}
      loaded={dropCamera}
      choose={(item) => {
        dropCamera();
        choose(item);
      }}
    />
  );
  const actions = (
    <>
      <button
        className="pg-action"
        aria-label="Reset"
        title="Restore Apex Circuit and the starting settings"
        onClick={restart}
      >
        <HeaderIcon name="reset" size={16} />
        <span>Reset</span>
      </button>
      <CopyButton
        share
        label={local.file ? "Share settings" : "Share"}
        text={location.origin + path}
      />
    </>
  );
  const code = (
    <PlaygroundCode
      source={
        !local.file
          ? "/" + sampleFile(layout)
          : local.file.name.toLowerCase().endsWith(".zip")
            ? "/path/to/your-track.tdviewer.zip"
            : "/path/to/your-track.snapshot.json"
      }
      local={!!local.file}
      narrow={narrow}
      options={visibleOptions}
      format={format}
      select={select}
      setting={last?.setting}
    />
  );
  // Code has its own tab on phones only.
  const current = tab === "code" && !narrow ? "settings" : tab;
  return (
    <main className="playground" data-tab={current}>
      <h1 className="visually-hidden">Playground</h1>
      <div className="pg-view">
        {!narrow && (
          <div className="pg-bar">
            {trackPicker}
            <div
              className="pg-segments"
              role="group"
              aria-label="Preview width"
            >
              <button aria-pressed={!phone} onClick={() => setPhone(false)}>
                Full width
              </button>
              <button aria-pressed={phone} onClick={() => setPhone(true)}>
                Phone
              </button>
            </div>
            {actions}
          </div>
        )}
        {invalid && (
          <p role="alert" className="pg-hint">
            This link had invalid options. Showing the default settings.
          </p>
        )}
        <div
          className={
            "pg-stage" +
            (phone && !narrow ? " mobile" : "") +
            (transparent ? " checkerboard" : "")
          }
        >
          <Screen host={viewer.host} error={viewer.error} state={state} />
        </div>
        {controls && !hint && <Playback viewer={viewer} options={options} />}
        {hint && (
          <p role="status" className="pg-hint playback-hint">
            {hint}
          </p>
        )}
      </div>
      <div className="pg-panel">
        <div className="pg-tabs">
          <div role="group" aria-label="Playground panel">
            {(["settings", "controls", "code"] as const).map(
              (name) =>
                (narrow || name !== "code") && (
                  <button
                    key={name}
                    aria-pressed={current === name}
                    onClick={() => open(name)}
                  >
                    {name[0].toUpperCase() + name.slice(1)}
                  </button>
                )
            )}
          </div>
          {narrow && actions}
        </div>
        {current !== "code" && (
          <div className="pg-scroll" key={current}>
            {controls ? (
              <Explorer viewer={viewer} options={options} />
            ) : (
              <PlaygroundOptions
                options={options}
                change={change}
                preset={preset}
                apply={apply}
                changed={last?.label}
                status={status}
                undo={last && undo}
                saveCamera={canSave ? saveCamera : undefined}
                clearCamera={
                  options.camera3D &&
                  (() => change({ camera3D: undefined }, "Camera angle"))
                }
              >
                {narrow && (
                  <section className="pg-row pg-track-row">
                    <h2>Track</h2>
                    {trackPicker}
                  </section>
                )}
              </PlaygroundOptions>
            )}
            {narrow && controls && <ControlsCode viewer={viewer} narrow />}
          </div>
        )}
        {(!narrow || current === "code") && (
          <div className="pg-dock">
            {controls ? <ControlsCode viewer={viewer} narrow={false} /> : code}
          </div>
        )}
      </div>
    </main>
  );
}
