import { useMemo, useState } from "react";
import { Play, Square } from "lucide-react";
import { playgroundPath, quickStart, wideCamera } from "./portal-model";
import { useNarrow } from "./portal-settings";
import { CopyButton, Screen, useViewer } from "./portal-viewer";
import "./home.css";

const { preview, starter, playground, track } = quickStart;
const routes = [
  [playground, "Show a track", "Pick a scene and copy the code for your site."],
  [
    "/explorer",
    "Build your own controls",
    "Connect your own buttons to the viewer.",
  ],
  [
    "/integrations",
    "Connect your backend",
    "Read tracks from your TrackDraw projects.",
  ],
  [
    "/docs/snapshots",
    "Use the track data",
    "Every obstacle and the Race Line as JSON.",
  ],
];
const examples = [
  [
    "race",
    "/integrations/race-event",
    "Race event website",
    "Switch between qualifying and the final on a race page.",
  ],
  [
    "article",
    "/develop?recipe=embed",
    "Blog article",
    "A course between two paragraphs, like a picture you can turn.",
  ],
  [
    "screen",
    "/develop?recipe=flight",
    "Event screen",
    "Fly laps between heats.",
  ],
];

function Starter() {
  const [format, setFormat] = useState<"JavaScript" | "React" | "HTML">(
    "JavaScript"
  );
  const code = starter[format];
  return (
    <div className="starter">
      <div>
        {(["JavaScript", "React", "HTML"] as const).map((f) => (
          <button
            key={f}
            aria-pressed={format === f}
            onClick={() => setFormat(f)}
          >
            {f}
          </button>
        ))}
        <CopyButton text={code} label="Copy" />
      </div>
      <pre>
        <code>
          {code
            .split(/("[^"]*"|\b(?:import|from|const|await|function|return)\b)/g)
            .map((token, i) =>
              i % 2 ? (
                <span
                  key={i}
                  className={token.startsWith('"') ? "literal" : "keyword"}
                >
                  {token}
                </span>
              ) : (
                token
              )
            )}
        </code>
      </pre>
    </div>
  );
}
const phoneCamera: typeof wideCamera = {
  position: [17, 53, 72],
  target: [25, 0, 21],
};
const choices = [
  ["daylight", "Daylight"],
  ["hall", "Sports hall"],
  ["alkmaar", "Alkmaar"],
  ["grid", "Grid"],
] as const;
function LiveDemo() {
  const narrow = useNarrow();
  const options = useMemo(
    () => ({
      ...preview,
      camera3D: narrow ? phoneCamera : wideCamera,
      showViewControls: false,
      showCameraControls: false,
      flyThrough: { ...preview.flyThrough, showControls: false },
    }),
    [narrow]
  );
  const { state, host, error, handle } = useViewer(options);
  const scene = state?.scene ?? preview.scene3D;
  const view = state?.view ?? preview.initialView;
  const flying =
    state?.cameraMode === "flight" || state?.cameraMode === "paused";
  const { source: _source, ...settings } = preview;
  const href = playgroundPath(track.id, {
    ...settings,
    scene3D: scene,
    initialView: view,
  });
  return (
    <section className="portal-width live-demo">
      <div className="lab-between">
        <h2>Change a setting, see the result</h2>
        <a href={href}>Every setting in the Playground</a>
      </div>
      <Screen host={host} state={state} error={error} />
      <div className="lab-actions">
        <div className="lab-tabs">
          {choices.map(([value, name]) => (
            <button
              key={value}
              aria-pressed={value === scene}
              disabled={!state?.cameraReady || view === "2d" || flying}
              onClick={() => handle.current?.update({ scene3D: value })}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="lab-tabs">
          {(["3d", "2d"] as const).map((value) => (
            <button
              key={value}
              aria-pressed={view === value}
              disabled={
                !state || flying || (value === "3d" && !state.available3D)
              }
              onClick={() => handle.current?.update({ view: value })}
            >
              {value.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          className="lab-button"
          disabled={
            !flying &&
            (!state?.cameraReady || !state.flightAvailable || view === "2d")
          }
          onClick={() =>
            flying
              ? handle.current?.flight.stop()
              : handle.current?.flight.play()
          }
        >
          {flying ? (
            <>
              <Square size={14} />
              Stop flight
            </>
          ) : (
            <>
              <Play size={14} />
              Fly the lap
            </>
          )}
        </button>
        <a className="preview-label" href="/docs/events#events">
          Preview
        </a>
        <code>
          {view === "2d" ? 'initialView: "2d"' : `scene3D: "${scene}"`}
        </code>
      </div>
    </section>
  );
}
export function Home() {
  return (
    <>
      <section className="course-hero">
        <div className="portal-width">
          <h1>
            Put your race
            <br />
            track on the web
          </h1>
          <p>
            Show it in 2D and 3D on your own site, with a few lines of code.
          </p>
          <Starter />
          <div className="lab-actions">
            <a className="lab-button hot" href="/docs/quick-start">
              Quick start
            </a>
            <a className="lab-button" href={playground}>
              Open the Playground
            </a>
          </div>
        </div>
      </section>
      <LiveDemo />
      <section className="course-ways">
        <h2 className="portal-width">Build with your track</h2>
        <div>
          {routes.map(([href, title, description]) => (
            <a href={href} key={title}>
              <strong>{title}</strong>
              {description}
            </a>
          ))}
        </div>
      </section>
      <section className="portal-width real-pages">
        <div className="lab-between">
          <h2>See it on a real page</h2>
          <a href="/develop">All examples</a>
        </div>
        <div className="example-links">
          {examples.map(([image, href, title, description]) => (
            <a key={href} href={href}>
              <span className={image} />
              <strong>{title}</strong>
              {description}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
