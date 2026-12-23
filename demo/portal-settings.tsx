import { useEffect, useState } from "react";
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
export function useNarrow() {
  const [narrow, set] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 800px)").matches
  );
  useEffect(() => {
    const query = matchMedia("(max-width: 800px)");
    const update = () => set(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}
export function Settings({
  options,
  change,
}: {
  options: PresentationOptions;
  change: (patch: PresentationOptions) => void;
}) {
  const transparent = options.presentation === "transparent";
  const flight = options.flyThrough;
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
              ["showViewControls", "View switch"],
              ["show3DAxes", "3D axes"],
              ["showCameraControls", "Camera buttons"],
              ["showScenePicker", "Scene picker"],
              ["showRaceLineCurtain", "Race line curtain"],
              ["showObstacleNumbers", "Obstacle numbers"],
              ["autoRotate", "Auto-rotate"],
            ] as const
          ).map(([field, label]) => (
            <label key={field}>
              {label}
              <input
                type="checkbox"
                disabled={
                  transparent &&
                  (field === "showCameraControls" ||
                    field === "showScenePicker")
                }
                checked={
                  options[field] ??
                  (!transparent &&
                    (field === "showViewControls" ||
                      field === "showRaceLineCurtain" ||
                      field === "show3DAxes"))
                }
                onChange={(e) => change({ [field]: e.target.checked })}
              />
            </label>
          ))}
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
                    flyThrough: e.target.checked
                      ? startingOptions.flyThrough
                      : undefined,
                  })
                }
              />
            </label>
          )}
          {flight && (
            <>
              {(
                [
                  ["showControls", "Playback buttons"],
                  ["autoplay", "Autoplay"],
                  ["loop", "Loop closed laps"],
                ] as const
              ).map(([field, label]) => (
                <label key={field}>
                  {label}
                  <input
                    type="checkbox"
                    checked={flight[field] ?? field === "showControls"}
                    onChange={(e) =>
                      change({
                        flyThrough: { ...flight, [field]: e.target.checked },
                      })
                    }
                  />
                </label>
              ))}
              <label>
                Speed · {flight.speedMps ?? 7} m/s
                <input
                  type="range"
                  min="1"
                  max="40"
                  value={flight.speedMps ?? 7}
                  onChange={(e) =>
                    change({
                      flyThrough: {
                        ...flight,
                        speedMps: e.target.valueAsNumber,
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
