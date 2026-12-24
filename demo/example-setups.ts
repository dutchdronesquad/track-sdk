import type { PresentationOptions } from "@trackdraw/schema/presentation";
import type { ViewerDesignSnapshot } from "@trackdraw/schema";
import { snippets } from "./portal-model";

type Setup = {
  options: PresentationOptions;
  reasons: [string, string][];
  css: string;
  markup?: string;
  script?: string;
};
const overview = {
  initialView: "3d",
  scene3D: "daylight",
  show3DAxes: false,
} as const;

export const setups = {
  article: {
    options: { ...overview, showRaceLineCurtain: false },
    reasons: [
      ["Between paragraphs", "Keep the course inside the text column."],
      [
        "No curtain",
        "The line stays visible without a wall obscuring the gates.",
      ],
    ],
    css: "article { max-width: 42rem; margin: auto; }\n#track { height: 360px; }",
    markup:
      '<article>\n  <p>Follow the line past the first gate.</p>\n  <div id="track"></div>\n  <p>Watch the turn into the finish.</p>\n</article>',
  },
  screen: {
    options: {
      ...overview,
      flyThrough: { autoplay: true, loop: true, showControls: true },
    },
    reasons: [
      ["Autoplay", "Start the lap when the display loads."],
      [
        "Repeat",
        "Keep flying between heats. The built-in controls let the organiser pause.",
      ],
    ],
    css: "body { margin: 0; }\n#track { height: 100dvh; }",
  },
  livestream: {
    options: { presentation: "transparent", showResetControl: false },
    reasons: [
      ["Transparent", "Your video stays visible around the course."],
      ["No buttons", "Nobody can click on a stream."],
      ["Fixed size", "OBS crops nothing when the scene changes."],
    ],
    css: `html, body {
  margin: 0;
  background: transparent;
}
#track {
  position: fixed;
  right: 40px;
  bottom: 120px;
  width: 560px;
  height: 340px;
}`,
  },
  briefing: {
    options: { initialView: "2d", showObstacleNumbers: true },
    reasons: [
      ["Top view", "See the whole course on a phone."],
      ["Numbered gates", "Refer to a gate by number during the briefing."],
    ],
    css: "#track { max-width: 390px; height: 480px; margin: auto; }",
  },
  club: {
    options: { ...overview, scene3D: "hall" },
    reasons: [
      ["Indoor scene", "Show the venue around the course."],
      [
        "Club night",
        "Keep times and directions outside the viewer so they stay readable.",
      ],
    ],
    css: "#track { height: 420px; border-radius: 12px; overflow: hidden; }",
    markup: '<p>Club night · Thursday at 19:00</p>\n<div id="track"></div>',
  },
  custom: {
    options: {
      ...overview,
      showViewControls: false,
      showResetControl: false,
      flyThrough: { showControls: false, loop: true },
    },
    reasons: [
      ["Your buttons", "Keep playback controls outside the canvas."],
      [
        "Live state",
        "Enable playback when the camera is ready. Seeking uses a fraction of a lap.",
      ],
    ],
    css: "#track { height: 420px; }\n#flight { display: flex; gap: 12px; }\n#lap { flex: 1; }",
    markup:
      '<div id="track"></div>\n<div id="flight">\n  <button id="play">Play</button>\n  <input id="lap" aria-label="Lap position" type="range" min="0" max="1" step=".001">\n</div>',
    script: `const play = document.querySelector("#play");
const lap = document.querySelector("#lap");
function sync(state) {
  play.disabled = lap.disabled = !state.cameraReady || !state.flightAvailable;
  play.textContent = state.cameraMode === "flight" ? "Pause" : "Play";
  lap.value = state.progress;
}
viewer.on("statechange", sync);
sync(viewer.getState());
play.onclick = () => viewer.getState().cameraMode === "flight"
  ? viewer.flight.pause() : viewer.flight.play();
lap.oninput = () => viewer.flight.seek(lap.valueAsNumber);`,
  },
  season: {
    options: overview,
    reasons: [
      ["One viewer", "Select another round without adding a second canvas."],
      [
        "Two files",
        "Save both snapshots in your public folder. Switch sources when a visitor picks a round.",
      ],
    ],
    css: "#track { height: 420px; }\nselect { margin-bottom: 12px; }",
    markup:
      '<select aria-label="Round" id="round">\n  <option value="breakwater">Breakwater Final</option>\n  <option value="harbour">Harbour Loop</option>\n</select>\n<div id="track"></div>',
    script:
      'const round = document.querySelector("#round");\nround.onchange = () => viewer.setSource("/" + round.value + ".snapshot.json");',
  },
  analysis: {
    options: { initialView: "2d", showObstacleNumbers: true },
    reasons: [
      ["Validated data", "Read the same snapshot used by the viewer."],
      [
        "Route estimate",
        "Join the race line points with straight segments, including the return on a closed lap. Climb counts only positive changes in height.",
      ],
    ],
    css: "#track { height: 420px; }\noutput { display: block; padding: 12px; }",
    markup: '<div id="track"></div>\n<output id="stats"></output>',
  },
  hero: {
    options: { presentation: "transparent", showResetControl: false },
    reasons: [
      ["Your background", "Use the event colours behind the course."],
      [
        "No embedded text",
        "Keep the event title in the page so it scales with the layout.",
      ],
    ],
    css: "header { background: #182b47; color: white; padding: 24px; }\n#track { height: 320px; }",
    markup:
      '<header>\n  <h1>Lowland Open</h1>\n  <div id="track"></div>\n</header>',
  },
} satisfies Record<string, Setup>;

export type ExampleId = keyof typeof setups;

export function analyse(snapshot: ViewerDesignSnapshot) {
  const line = snapshot.design.shapes.find(
    (shape) => shape.kind === "polyline"
  );
  if (!line) return "No race line";
  const points = line.points;
  let length = 0,
    climb = 0;
  for (let i = 1; i < points.length + (line.closed ? 1 : 0); i++) {
    const a = points[i - 1],
      b = points[i % points.length];
    const dz = (b.z ?? 0) - (a.z ?? 0);
    length += Math.hypot(b.x - a.x, b.y - a.y, dz);
    climb += Math.max(0, dz);
  }
  const obstacles = snapshot.design.shapes
    .filter((s) => s.kind !== "polyline")
    .map((s) => s.kind);
  return (
    length.toFixed(1) +
    " m · " +
    climb.toFixed(1) +
    " m climb · Snapshot order: " +
    obstacles.join(" → ")
  );
}

export function viewerScript(id: ExampleId, track: string) {
  const setup: Setup = setups[id];
  const code = snippets(setup.options, true).JavaScript.replace(
    "./track.snapshot.json",
    "/" + track + ".snapshot.json"
  );
  if (id === "analysis")
    return `import { validateViewerDesignSnapshot } from "@trackdraw/schema";
const response = await fetch("/${track}.snapshot.json");
const snapshot = validateViewerDesignSnapshot(await response.json());
${code.replace('"/' + track + '.snapshot.json"', "snapshot")}

const line = snapshot.design.shapes.find(s => s.kind === "polyline");
if (line) {
  const points = line.points.slice();
  if (line.closed) points.push(points[0]);
  let length = 0, climb = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    const dz = (b.z ?? 0) - (a.z ?? 0);
    length += Math.hypot(b.x-a.x, b.y-a.y, dz);
    climb += Math.max(0, dz);
  }
  document.querySelector("#stats").textContent =
    length.toFixed(1) + " m · " + climb.toFixed(1) + " m climb · Snapshot order: " +
    snapshot.design.shapes.filter(s => s.kind !== "polyline").map(s => s.kind).join(" → ");
}`;
  return code + (setup.script ? "\n\n" + setup.script : "");
}
