import {
  parsePresentation,
  type PresentationOptions,
} from "@trackdraw/schema/presentation";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import { projects } from "./race-event/model";
import { eventTracks, recipes, sampleSnapshot } from "./examples";

const extraTracks = [
  {
    id: "club",
    name: projects[2].title,
    design: projects[2].snapshot.design,
  },
  {
    id: "no-line",
    name: "No Race Line",
    design: {
      ...projects[0].snapshot.design,
      title: "No Race Line",
      shapes: projects[0].snapshot.design.shapes.filter(
        (shape) => shape.kind !== "polyline"
      ),
    },
  },
];
export const layouts = [
  {
    id: "circuit",
    name: "Flight circuit",
    design: recipes.find((recipe) => recipe.id === "flight")!.design,
  },
  {
    id: "technical",
    name: "Technical Challenge",
    design: { ...eventTracks[1].design, title: "Technical Challenge" },
  },
  ...projects.slice(0, 2).map(({ id, title, snapshot }) => ({
    id,
    name: title,
    design: snapshot.design,
  })),
];
export const playgroundTracks = [...layouts, ...extraTracks];
export const wideCamera: PresentationOptions["camera3D"] = {
  position: [15, 43, 61],
  target: [25, 0, 21],
};
export const narrowCamera: PresentationOptions["camera3D"] = {
  position: [16, 70, 91],
  target: [25, 0, 21],
};
export const startingOptions: PresentationOptions = {
  initialView: "3d",
  scene3D: "alkmaar",
  theme: "light",
  show3DAxes: false,
  controls: ["view", "camera", "flight"],
  showViewControls: true,
  showRaceLineCurtain: true,
  showObstacleNumbers: false,
  flight: { loop: true, speed: 7 },
};

// Framed viewer defaults. An empty flight object still enables flight.
const defaults: PresentationOptions = {
  initialView: "2d",
  scene3D: "auto",
  theme: "light",
  showViewControls: true,

  showRaceLineCurtain: true,
  showObstacleNumbers: false,
  showScenePicker: false,
  // Keep explicit axis settings in snippets for older viewer versions.
};
function differences<T extends object>(value: T, base: T): T {
  const result = { ...value };
  for (const key of Object.keys(base) as (keyof T)[]) {
    if (result[key] === base[key]) delete result[key];
  }
  return result;
}
export function displayOptions(options: PresentationOptions) {
  const result = differences<PresentationOptions>(
    options,
    options.presentation === "transparent"
      ? {
          ...defaults,
          initialView: "3d",
          showViewControls: false,
          showRaceLineCurtain: false,
          show3DAxes: false,
          showResetControl: true,
        }
      : defaults
  );
  if (options.flight)
    result.flight = differences(options.flight, {
      autoplay: false,
      loop: false,
      speed: 7,
    });
  return result;
}

export function readPlayground(search: string) {
  const query = new URLSearchParams(search);
  // Keep previously shared Playground links working.
  let id = query.get("track");
  if (id === "harbour") id = "apex-circuit";
  if (id === "breakwater") id = "apex-finals";
  const layout =
    playgroundTracks.find((track) => track.id === id) ?? layouts[0];
  const raw = query.get("options");
  if (raw && raw.length <= 3000) {
    try {
      const { options } = parsePresentation({
        version: 1,
        source: { type: "project", projectId: layout.id },
        options: JSON.parse(raw),
      });
      return { layout, options, invalid: false };
    } catch {
      /* fall back to a known configuration */
    }
  }
  return { layout, options: startingOptions, invalid: raw !== null };
}
export function playgroundPath(track: string, options: PresentationOptions) {
  return (
    "/playground?" +
    new URLSearchParams({
      track,
      options: JSON.stringify(displayOptions(options)),
    })
  );
}
const samples = new Map(
  layouts.map((track) => {
    const snapshot = sampleSnapshot(track.design);
    return [
      track.design,
      { ...snapshot, snapshotId: getViewerSnapshotId(snapshot) },
    ] as const;
  })
);
export function cmsRecord(
  track: (typeof layouts)[number],
  options: PresentationOptions,
  pin: boolean
) {
  const snapshot = samples.get(track.design)!;
  const { snapshotId } = snapshot;
  const record = parsePresentation({
    version: 1,
    source: pin
      ? { type: "snapshot", snapshotId }
      : { type: "project", projectId: track.id },
    options,
  });
  return { record, snapshot, track };
}
// A sample edit replaces the obstacles without changing the saved CMS record.
export function eventSnapshot(
  saved: ReturnType<typeof cmsRecord>,
  changed: boolean
) {
  if (!changed || saved.record.source.type === "snapshot")
    return saved.snapshot;
  const replacement = layouts.find((layout) => layout.id !== saved.track.id)!;
  return samples.get(replacement.design)!;
}
export function snippets(options: PresentationOptions, compact = false) {
  const json = JSON.stringify(options, null, 2);
  const imports =
    'import { mountTrack } from "@trackdraw/viewer";\nimport "@trackdraw/viewer/static/trackdraw-viewer.css";';
  const config = JSON.stringify(
    { source: "./track.snapshot.json", ...options },
    null,
    2
  );
  return {
    JavaScript:
      imports +
      (compact ? "" : '\n\n// <div id="track" style="height: 480px"></div>') +
      '\nconst viewer = await mountTrack("#track", ' +
      config +
      ");" +
      (compact ? "" : "\n\n// On removal, call viewer.destroy()"),
    React:
      'import { useEffect, useRef } from "react";\n' +
      imports +
      "\n\nexport default function Track() {\n  const host = useRef(null);\n  useEffect(() => {\n    const abort = new AbortController();\n    const pending = mountTrack(host.current, {\n      signal: abort.signal,\n      ..." +
      config.replaceAll("\n", "\n      ") +
      "\n    }).catch(error => {\n      if (!abort.signal.aborted) console.error(error);\n    });\n    return () => {\n      abort.abort();\n      pending.then(viewer => viewer?.destroy());\n    };\n  }, []);\n  return <div ref={host} style={{height: 480}} />;\n}",
    HTML:
      '<!-- Serve the two files from @trackdraw/viewer/dist/static alongside this page. -->\n<link rel="stylesheet" href="./trackdraw-viewer.css">\n<div id="track" style="height: 480px"></div>\n<script src="./trackdraw-viewer.global.js"></script>\n<script type="module">\n  const viewer = await TrackDrawViewer.mountTrack("#track", ' +
      config.replaceAll("<", "\\u003c").replaceAll("\n", "\n  ") +
      ");\n</script>",
    JSON: json,
  };
}

// Drop quotes around option names and put short lists and objects on one line.
export function formatOptions(code: string) {
  const inline = (text: string, block: RegExp) =>
    text.replace(block, (whole, start: string, items: string, end: string) => {
      const line = start + items.trim().replace(/\s*\n\s*/g, " ") + end;
      return line.length <= 60 ? line : whole;
    });
  // Lists first, so an object that holds only short lists can follow.
  const lists = inline(code, /^( *"\w+": \[)\n([^[\]{}]+)(\])/gm);
  return inline(lists, /^( *"\w+": \{)(\n[^{}]+)(\})/gm)
    .replace(/^( *"\w+": \{)(\S.*\S)(\},?)$/gm, "$1 $2 $3")
    .replace(/"(\w+)": /g, "$1: ");
}
// First and last line of an option, or -1 when the code does not contain it.
export function settingLines(code: string, name?: string): [number, number] {
  const lines = code.split("\n");
  const from = name
    ? lines.findIndex((line) => new RegExp(`^ *"?${name}"?:`).test(line))
    : -1;
  if (from < 0 || !/[[{]$/.test(lines[from])) return [from, from];
  const indent = lines[from].search(/\S/);
  const end = lines.findIndex(
    (line, i) => i > from && line.search(/\S/) === indent
  );
  return [from, end < 0 ? from : end];
}

// Keep the npm starter free of flight controls.
const starterTrack = layouts[0];
const starterOptions = {
  initialView: "3d",
  scene3D: "daylight",
  show3DAxes: false,
} as const;
const interactiveOptions = {
  ...starterOptions,
  controls: ["view", "camera", "flight"],
  flight: { loop: false },
} satisfies PresentationOptions;
const starter = snippets({ ...starterOptions, camera3D: wideCamera });
export const quickStart = {
  track: starterTrack,
  preview: {
    source: sampleSnapshot(starterTrack.design),
    ...interactiveOptions,
  },
  playground: playgroundPath(starterTrack.id, interactiveOptions),
  code: starter.JavaScript,
  starter: snippets({ initialView: "3d" }, true),
};

const controlNames = [
  "view",
  "camera",
  "scene",
  "flight",
  "fullscreen",
] as const;
type Control = (typeof controlNames)[number];
export function hasControl(o: PresentationOptions, name: Control): boolean {
  if (o.controls === "auto") return name !== "scene" && name !== "fullscreen";
  if (o.controls !== undefined)
    return !!o.controls && o.controls.includes(name);
  if (name === "view")
    return o.showViewControls ?? o.presentation !== "transparent";
  if (name === "scene") return !!o.showScenePicker;
  if (name === "camera")
    return o.presentation !== "transparent" && o.showViewControls !== false;
  return name === "flight";
}
export function toggleControl(
  o: PresentationOptions,
  name: Control,
  on: boolean
): PresentationOptions {
  return {
    controls: controlNames.filter((key) =>
      key === name ? on : hasControl(o, key)
    ),
  };
}
