import { hasControl, toggleControl } from "./portal-model";
import { useSyncExternalStore, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  viewerScenes,
  type PresentationOptions,
} from "@trackdraw/schema/presentation";
import { layouts, startingOptions } from "./portal-model";
export const scenes = {
  auto: "Saved venue",
  grid: "Grid",
  daylight: "Daylight",
  hall: "Sports hall",
  alkmaar: "Sportpaleis Alkmaar",
};
type Layout = (typeof layouts)[number];
export function LayoutPicker({
  layout,
  choose,
}: {
  layout: Layout;
  choose: (layout: Layout) => void;
}) {
  return (
    <label>
      Track
      <select
        value={layout.id}
        onChange={(e) => choose(layouts.find((t) => t.id === e.target.value)!)}
      >
        {layouts.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
const narrowQuery = "(max-width: 800px)";
function subscribeWidth(notify: () => void) {
  const query = matchMedia(narrowQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
export function useNarrow() {
  return useSyncExternalStore(
    subscribeWidth,
    () => matchMedia(narrowQuery).matches,
    () => false
  );
}
export function Settings({
  options,
  change,
}: {
  options: PresentationOptions;
  change: (patch: PresentationOptions) => void;
}) {
  const transparent = options.presentation === "transparent";
  const flight = options.flight;
  const [open, toggle] = useState(false);
  const narrow = useNarrow();
  return (
    <>
      <label>
        Start view
        <select
          value={options.initialView ?? (transparent ? "3d" : "2d")}
          onChange={(e) =>
            change({ initialView: e.target.value === "3d" ? "3d" : "2d" })
          }
        >
          <option value="3d">3D overview</option>
          <option value="2d">2D map</option>
        </select>
      </label>
      <label>
        3D scene
        <select
          disabled={transparent}
          value={options.scene3D ?? "auto"}
          onChange={(e) =>
            change({ scene3D: viewerScenes.find((s) => s === e.target.value) })
          }
        >
          {viewerScenes.map((s) => (
            <option key={s} value={s}>
              {scenes[s]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Theme
        <select
          value={options.theme ?? "light"}
          onChange={(e) =>
            change({ theme: e.target.value === "dark" ? "dark" : "light" })
          }
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      {narrow && (
        <button
          className="lab-button lab-more"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? "Hide settings" : "Display & flight settings"}{" "}
          <SlidersHorizontal size={15} />
        </button>
      )}
      {(!narrow || open) && (
        <>
          <h3>Display</h3>
          {(
            [
              ["view", "View switch"],
              ["camera", "Camera buttons"],
              ["scene", "Scene picker"],
            ] as const
          ).map(([field, label]) => (
            <label key={field}>
              {label}
              <input
                type="checkbox"
                disabled={transparent && field !== "view"}
                checked={hasControl(options, field)}
                onChange={(e) =>
                  change(toggleControl(options, field, e.target.checked))
                }
              />
            </label>
          ))}
          {(
            [
              ["show3DAxes", "3D axes"],
              ["showRaceLineCurtain", "Race line curtain"],
              ["showObstacleNumbers", "Obstacle numbers"],
            ] as const
          ).map(([field, label]) => (
            <label key={field}>
              {label}
              <input
                type="checkbox"
                checked={
                  options[field] ??
                  (field === "showRaceLineCurtain" && !transparent)
                }
                onChange={(e) => change({ [field]: e.target.checked })}
              />
            </label>
          ))}
          <label>
            Auto-rotate
            <input
              type="checkbox"
              checked={!!options.camera?.rotate}
              onChange={(e) => change({ camera: { rotate: e.target.checked } })}
            />
          </label>
          <h3>Fly-through</h3>
          {transparent ? (
            <p>Choose a framed preset for scenes, camera buttons and flight.</p>
          ) : (
            <label>
              Enable flight
              <input
                type="checkbox"
                checked={!!flight}
                onChange={(e) =>
                  change({
                    flight: e.target.checked
                      ? startingOptions.flight
                      : undefined,
                  })
                }
              />
            </label>
          )}
          {flight && (
            <label>
              Playback buttons
              <input
                type="checkbox"
                checked={hasControl(options, "flight")}
                onChange={(e) =>
                  change(toggleControl(options, "flight", e.target.checked))
                }
              />
            </label>
          )}
          {flight && (
            <>
              {(
                [
                  ["autoplay", "Autoplay"],
                  ["loop", "Loop closed laps"],
                ] as const
              ).map(([field, label]) => (
                <label key={field}>
                  {label}
                  <input
                    type="checkbox"
                    checked={!!flight[field]}
                    onChange={(e) =>
                      change({
                        flight: { ...flight, [field]: e.target.checked },
                      })
                    }
                  />
                </label>
              ))}
              <label>
                Speed · {flight.speed ?? 7} m/s
                <input
                  type="range"
                  min="1"
                  max="40"
                  value={flight.speed ?? 7}
                  onChange={(e) =>
                    change({
                      flight: {
                        ...flight,
                        speed: e.target.valueAsNumber,
                      },
                    })
                  }
                />
              </label>
            </>
          )}
        </>
      )}{" "}
    </>
  );
}
