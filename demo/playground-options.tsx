import { ChevronDown } from "lucide-react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { presets, type Preset, changedSettings } from "./playground-presets";
import { scenes } from "./portal-settings";
import { startingOptions } from "./portal-model";

type Props = {
  options: PresentationOptions;
  change: (patch: PresentationOptions) => void;
  preset: Preset;
  apply: (preset: Preset) => void;
  narrow: boolean;
  initial: boolean;
};
function Toggle({
  label,
  checked,
  update,
  preview = false,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  update: (checked: boolean) => void;
  preview?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="pg-toggle">
      <span>
        {label}
        {preview && (
          <>
            {" "}
            <small>Preview</small>
          </>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => update(e.target.checked)}
      />
    </label>
  );
}
export function PlaygroundOptions({
  options: o,
  change,
  preset,
  apply,
  narrow,
  initial,
}: Props) {
  const edits = changedSettings(
    o,
    initial ? { ...preset.options, theme: o.theme } : preset.options
  );
  const transparent = o.presentation === "transparent";
  const flight = o.flyThrough;
  const theme = (
    <div className="pg-choice">
      Theme
      <div className="pg-segments" role="group" aria-label="Theme">
        {(["light", "dark"] as const).map((theme) => (
          <button
            key={theme}
            aria-pressed={(o.theme ?? "light") === theme}
            onClick={() => change({ theme })}
          >
            {theme === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
    </div>
  );
  const layers = (
    <>
      <Toggle
        label="Height curtain"
        checked={o.showRaceLineCurtain ?? !transparent}
        update={(showRaceLineCurtain) => change({ showRaceLineCurtain })}
      />
      <Toggle
        label="Obstacle numbers"
        checked={o.showObstacleNumbers ?? false}
        update={(showObstacleNumbers) => change({ showObstacleNumbers })}
      />
      <Toggle
        label="Axes"
        checked={o.show3DAxes ?? !transparent}
        update={(show3DAxes) => change({ show3DAxes })}
      />
    </>
  );
  const basicFlight = transparent ? (
    <p>Choose a framed preset for scenes, camera buttons and flight.</p>
  ) : (
    <>
      <Toggle
        label="Let visitors fly"
        preview
        checked={!!flight}
        update={(on) =>
          change({ flyThrough: on ? startingOptions.flyThrough : undefined })
        }
      />
      {flight && (
        <Toggle
          label="Repeat the lap"
          checked={flight.loop ?? false}
          update={(loop) => change({ flyThrough: { ...flight, loop } })}
        />
      )}
    </>
  );
  const groups = {
    Layers: layers,
    Buttons: (
      <>
        {narrow && theme}
        <Toggle
          label="View switch"
          checked={o.showViewControls ?? !transparent}
          update={(showViewControls) => change({ showViewControls })}
        />
        <Toggle
          label="Camera buttons"
          disabled={transparent}
          checked={!!o.showCameraControls}
          update={(showCameraControls) => change({ showCameraControls })}
        />
        <Toggle
          label="Scene picker"
          disabled={transparent}
          checked={!!o.showScenePicker}
          update={(showScenePicker) => change({ showScenePicker })}
        />
        {flight && (
          <Toggle
            label="Playback buttons"
            checked={flight.showControls ?? true}
            update={(showControls) =>
              change({ flyThrough: { ...flight, showControls } })
            }
          />
        )}
      </>
    ),
    Camera: (
      <>
        <label>
          Start view
          <select
            value={o.initialView ?? (transparent ? "3d" : "2d")}
            onChange={(e) =>
              change({ initialView: e.target.value === "3d" ? "3d" : "2d" })
            }
          >
            <option value="3d">3D overview</option>
            <option value="2d">2D map</option>
          </select>
        </label>
        <Toggle
          label="Auto-rotate"
          preview
          checked={!!o.autoRotate}
          update={(autoRotate) => change({ autoRotate })}
        />
        <button
          disabled={transparent}
          onClick={() => change({ scene3D: "auto" })}
        >
          Use saved venue
        </button>
      </>
    ),
    Flight: (
      <>
        {narrow && basicFlight}
        {flight && (
          <>
            <Toggle
              label="Autoplay"
              checked={!!flight.autoplay}
              update={(autoplay) =>
                change({ flyThrough: { ...flight, autoplay } })
              }
            />
            <label>
              Speed · {flight.speedMps ?? 7} m/s
              <input
                type="range"
                min="1"
                max="40"
                value={flight.speedMps ?? 7}
                onChange={(e) =>
                  change({
                    flyThrough: { ...flight, speedMps: e.target.valueAsNumber },
                  })
                }
              />
            </label>
          </>
        )}
      </>
    ),
  };
  return (
    <>
      <section className="pg-presets">
        <h3 id="presets">Start from a preset</h3>
        <div role="group" aria-labelledby="presets">
          {presets.map((item) => (
            <button
              key={item.id}
              aria-pressed={preset === item}
              onClick={() => apply(item)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <p role="status">
          {preset.description +
            " " +
            (edits
              ? `You changed ${edits} ${edits === 1 ? "setting" : "settings"}.`
              : "No settings changed.")}
        </p>
      </section>
      <section>
        <h3>Look</h3>
        <div className="pg-choice">
          Scene
          <div className="pg-segments" role="group" aria-label="3D scene">
            {(["daylight", "hall", "alkmaar", "grid"] as const).map(
              (scene3D) => (
                <button
                  key={scene3D}
                  disabled={transparent}
                  aria-pressed={o.scene3D === scene3D}
                  onClick={() => change({ scene3D })}
                >
                  {scene3D === "hall"
                    ? "Hall"
                    : scene3D === "alkmaar"
                      ? "Alkmaar"
                      : scenes[scene3D]}
                </button>
              )
            )}
          </div>
        </div>
        {!narrow && theme}
      </section>
      {!narrow && (
        <>
          <section>
            <h3>Layers</h3>
            {layers}
          </section>
          <section>
            <h3>Flight</h3>
            {basicFlight}
          </section>
        </>
      )}
      {Object.entries(groups).map(([name, content]) =>
        !narrow &&
        (name === "Layers" || (name === "Flight" && !flight)) ? null : (
          <details key={name}>
            <summary>
              {!narrow && name === "Flight" ? "Flight options" : name}
              <ChevronDown size={18} />
            </summary>
            {content}
          </details>
        )
      )}
    </>
  );
}
