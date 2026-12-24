import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { displayOptions, startingOptions } from "./portal-model";

export type Preset = {
  id: string;
  name: string;
  description: string;
  options: PresentationOptions;
};

export const presets: Preset[] = [
  {
    id: "interactive",
    name: "Interactive",
    description: "Built-in buttons, visitors explore.",
    options: startingOptions,
  },
  {
    id: "clean",
    name: "Clean",
    description: "Show a daylight view without buttons or the height curtain.",
    options: {
      initialView: "3d",
      scene3D: "daylight",
      showViewControls: false,
      show3DAxes: false,
      showRaceLineCurtain: false,
    },
  },
  {
    id: "event",
    name: "Event screen",
    description: "Play the flight automatically and repeat closed laps.",
    options: {
      initialView: "3d",
      scene3D: "daylight",
      showViewControls: false,
      show3DAxes: false,
      controls: false,
      flight: { autoplay: true, loop: true },
    },
  },
  {
    id: "overview",
    name: "Overview",
    description: "Start with a numbered 2D map for the briefing.",
    options: { initialView: "2d", showObstacleNumbers: true },
  },
  {
    id: "analysis",
    name: "Analysis",
    description:
      "Inspect heights on a 3D grid and check obstacle numbers in 2D.",
    options: {
      initialView: "3d",
      scene3D: "grid",
      showScenePicker: true,
      controls: ["view", "camera", "flight", "scene"],
      layers: { grid: true },
      showObstacleNumbers: true,
      flight: { speed: 3 },
    },
  },
  {
    id: "transparent",
    name: "Transparent",
    description: "Fit the 3D track over your page without a backdrop.",
    options: { presentation: "transparent", showResetControl: false },
  },
];

// Compare effective settings, not property order or explicitly written defaults.
export function changedSettings(
  options: PresentationOptions,
  base: PresentationOptions
) {
  const { flight, ...current } = displayOptions(options);
  const { flight: original, ...initial } = displayOptions(base);
  function count(a: Record<string, unknown>, b: Record<string, unknown>) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
      (key) => JSON.stringify(a[key]) !== JSON.stringify(b[key])
    ).length;
  }
  return (
    count(current, initial) +
    (flight && original
      ? count(flight, original)
      : Number(!!flight !== !!original))
  );
}

export function selectedPreset(search: string, options: PresentationOptions) {
  const query = new URLSearchParams(search);
  // The ID labels the starting point only. Always render the saved options.
  return (
    presets.find((p) => p.id === query.get("preset")) ??
    presets.find((p) => changedSettings(options, p.options) === 0) ??
    presets[0]
  );
}
