import { useId, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  viewerScenes,
  type PresentationOptions,
} from "@trackdraw/schema/presentation";
import { presets, type Preset } from "./playground-presets";
import { presetPictures } from "./playground-pictures";
import { scenes } from "./portal-settings";
import { hasControl, toggleControl, startingOptions } from "./portal-model";
import { useDarkTheme } from "./use-dark-theme";

type Props = {
  options: PresentationOptions;
  /** The label names the setting for Undo and marks its row. */
  change: (patch: PresentationOptions, label: string) => void;
  preset: Preset;
  apply: (preset: Preset) => void;
  /** Label of the last changed setting. */
  changed?: string;
  status: string;
  undo?: () => void;
  /** Saves the current camera. Missing while there is no camera to read. */
  saveCamera?: () => void;
  clearCamera?: () => void;
  children?: ReactNode;
};

export function PlaygroundOptions({
  options: o,
  change,
  preset,
  apply,
  changed,
  status,
  undo,
  saveCamera,
  clearCamera,
  children,
}: Props) {
  const id = useId();
  const dark = useDarkTheme();
  const transparent = o.presentation === "transparent";
  const flight = o.flight;
  const view = o.initialView ?? (transparent ? "3d" : "2d");
  const row = (label: string) => ({
    className: "pg-row",
    "data-changed": changed === label || undefined,
  });
  const toggle = (
    label: string,
    checked: boolean,
    patch: (checked: boolean) => PresentationOptions,
    disabled = false
  ) => (
    <label {...row(label)}>
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        disabled={disabled}
        onChange={(e) => change(patch(e.target.checked), label)}
      />
    </label>
  );
  const choice = <T extends string>(
    label: string,
    value: T,
    items: readonly (readonly [T, string])[],
    patch: (value: T) => PresentationOptions
  ) => (
    <div {...row(label)}>
      <span>{label}</span>
      <div className="pg-segments" role="group" aria-label={label}>
        {items.map(([key, name]) => (
          <button
            key={key}
            aria-pressed={value === key}
            onClick={() => change(patch(key), label)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {children}
      <section className="pg-presets">
        <div>
          <h2 id={id}>Start from</h2>
          <p role="status">{status}</p>
          {undo && <button onClick={undo}>Undo</button>}
        </div>
        <div role="group" aria-labelledby={id}>
          {presets.map((item) => (
            <button
              key={item.id}
              title={item.description}
              aria-pressed={preset === item}
              onClick={() => apply(item)}
            >
              <img src={presetPictures[item.id][dark ? 1 : 0]} alt="" />
              {item.name}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Look</h2>
        <label {...row("Scene")}>
          <span>Scene</span>
          <span className="pg-select">
            <select
              disabled={transparent}
              value={o.scene3D ?? "auto"}
              onChange={(e) =>
                change(
                  { scene3D: viewerScenes.find((s) => s === e.target.value) },
                  "Scene"
                )
              }
            >
              {viewerScenes.map((scene) => (
                <option key={scene} value={scene}>
                  {scenes[scene]}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden />
          </span>
        </label>
        {choice(
          "Theme",
          o.theme ?? "light",
          [
            ["light", "Light"],
            ["dark", "Dark"],
            ["auto", "Auto"],
          ],
          (theme) => ({ theme })
        )}
        {choice(
          "Opens in",
          view,
          [
            ["3d", "3D"],
            ["2d", "2D"],
          ],
          (initialView) => ({ initialView })
        )}
        <div {...row("Camera angle")}>
          <span>Camera</span>
          {clearCamera && (
            <button className="pg-link" onClick={clearCamera}>
              Clear
            </button>
          )}
          <button
            className="pg-small"
            disabled={!saveCamera}
            title="Start visitors from the angle you see now"
            onClick={saveCamera}
          >
            Use this angle
          </button>
        </div>
        {toggle("Auto-rotate", !!o.camera?.rotate, (rotate) => ({
          camera: rotate ? { rotate } : undefined,
        }))}
      </section>
      <section>
        <h2>On the track</h2>
        {toggle(
          "Height curtain",
          o.showRaceLineCurtain ?? !transparent,
          (showRaceLineCurtain) => ({ showRaceLineCurtain })
        )}
        {toggle(
          "Obstacle numbers in 2D",
          !!o.showObstacleNumbers,
          (showObstacleNumbers) => ({ showObstacleNumbers })
        )}
        {toggle("Axes", !!o.show3DAxes, (show3DAxes) => ({
          show3DAxes,
        }))}
      </section>
      <section>
        <h2>Buttons in the viewer</h2>
        {toggle("2D and 3D", hasControl(o, "view"), (on) =>
          toggleControl(o, "view", on)
        )}
        {toggle(
          "Camera buttons",
          hasControl(o, "camera"),
          (on) => toggleControl(o, "camera", on),
          transparent
        )}
        {toggle(
          "Fly",
          !!flight && hasControl(o, "flight"),
          (on) => toggleControl(o, "flight", on),
          !flight
        )}
        {toggle(
          "Scene picker",
          hasControl(o, "scene"),
          (on) => toggleControl(o, "scene", on),
          transparent
        )}
      </section>
      <section>
        <h2>Flight</h2>
        {toggle(
          "Visitors can fly the lap",
          !!flight,
          (on) => ({ flight: on ? startingOptions.flight : undefined }),
          transparent
        )}
        {flight && (
          <>
            {toggle("Start by itself", !!flight.autoplay, (autoplay) => ({
              flight: { ...flight, autoplay },
            }))}
            {toggle("Repeat", !!flight.loop, (loop) => ({
              flight: { ...flight, loop },
            }))}
            <label {...row("Speed")}>
              <span>Speed</span>
              <input
                type="range"
                min="1"
                max="40"
                value={flight.speed ?? 7}
                onChange={(e) =>
                  change(
                    { flight: { ...flight, speed: e.target.valueAsNumber } },
                    "Speed"
                  )
                }
              />
              <code>{flight.speed ?? 7} m/s</code>
            </label>
          </>
        )}
      </section>
    </>
  );
}
