import raceImage from "./assets/portal/sh-race.webp";
import articleImage from "./assets/portal/sh-article.webp";
import screenImage from "./assets/portal/sh-screen.webp";
import { useDarkTheme } from "./use-dark-theme";
import { useMemo, useState } from "react";
import { HeaderIcon } from "./header-icon";
import liveLight from "./assets/portal/live-light.webp";
import liveDark from "./assets/portal/live-dark.webp";
import mobileLight from "./assets/portal/pgm-light.webp";
import mobileDark from "./assets/portal/pgm-dark.webp";
import { Square } from "lucide-react";
import { projects } from "./race-event/model";
import { playgroundPath, quickStart, wideCamera } from "./portal-model";
import { useNarrow } from "./portal-settings";
import { CopyButton, Screen, useViewer } from "./portal-viewer";
import "./home.css";

const { preview, starter, playground } = quickStart;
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
const images: Record<string, string> = {
  race: raceImage,
  article: articleImage,
  screen: screenImage,
};
const examples = [
  [
    "race",
    "/integrations/race-event",
    "Race event website",
    "Schedule, qualifying and final, with the track the organiser published.",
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
    "Flies laps by itself between heats.",
  ],
];

function Starter() {
  const narrow = useNarrow();
  const [format, setFormat] = useState<"JavaScript" | "React" | "HTML">(
    "JavaScript"
  );
  const code = (
    format === "JavaScript"
      ? starter.JavaScript.replace(/"(source|initialView)":/g, "$1:").replace(
          '"3d"\n',
          '"3d",\n'
        )
      : starter[format]
  )
    .replaceAll("./track.snapshot.json", "/harbour.snapshot.json")
    .replace("\nconst viewer", "\n\nconst viewer");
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
        <CopyButton
          icon={<HeaderIcon name="copy" size={15} />}
          text={code}
          label="Copy"
        />
      </div>
      <pre>
        <code>
          {code
            .split(
              /("[^"]*"|\b(?:import|from|const|await|function|return|source|initialView)\b)/g
            )
            .map((token, i) =>
              i % 2 ? (
                <span
                  key={i}
                  className={
                    token.startsWith('"')
                      ? "literal"
                      : token === "source" || token === "initialView"
                        ? "property"
                        : token === "from" && format === "JavaScript"
                          ? "keyword wrap-import"
                          : "keyword"
                  }
                >
                  {narrow &&
                  token === '"@trackdraw/viewer/static/trackdraw-viewer.css"' &&
                  format === "JavaScript" ? (
                    <>
                      {token.slice(0, token.lastIndexOf("/") + 1)}
                      <span className="wrap-import">
                        {token.slice(token.lastIndexOf("/") + 1)}
                      </span>
                    </>
                  ) : (
                    token
                  )}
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
  position: [23, 41, 54],
  target: [23, 0, 16],
};
const choices = [
  ["daylight", "Daylight"],
  ["hall", "Sports hall"],
  ["alkmaar", "Alkmaar"],
  ["grid", "Grid"],
] as const;
function LiveDemo() {
  const dark = useDarkTheme();
  const [selected, select] = useState<(typeof choices)[number][0]>();
  const scene = selected ?? (dark ? "hall" : "daylight");
  const narrow = useNarrow();
  const track = projects[narrow ? 0 : 1];
  const options = useMemo(
    () => ({
      ...preview,
      source: track.snapshot,
      scene3D: scene,

      camera3D: narrow
        ? phoneCamera
        : ({
            position: [23, 29, 45],
            target: [23, 0, 16],
          } as typeof wideCamera),
      showViewControls: false,
      showCameraControls: false,
      flyThrough: { ...preview.flyThrough, showControls: false },
    }),
    [narrow, track, scene]
  );
  const { state, host, error, handle } = useViewer(options);

  const view = state?.view ?? preview.initialView;
  const flying =
    state?.cameraMode === "flight" || state?.cameraMode === "paused";
  const { source: _source, ...settings } = preview;
  const href = playgroundPath(track.id, {
    ...settings,
    camera3D: options.camera3D,
    scene3D: scene,
    initialView: view,
  });
  return (
    <section className="portal-width live-demo">
      <div className="lab-between">
        <h2>Change a setting, see the result</h2>
        <a href={href}>Every setting in the Playground</a>
      </div>
      <Screen
        poster={
          selected
            ? undefined
            : narrow
              ? dark
                ? mobileDark
                : mobileLight
              : dark
                ? liveDark
                : liveLight
        }
        host={host}
        state={state}
        error={error}
      />
      <div className="lab-actions">
        <div className="lab-tabs">
          {choices.map(([value, name]) => (
            <button
              key={value}
              aria-pressed={value === scene}
              disabled={!state?.cameraReady || view === "2d" || flying}
              onClick={() => select(value)}
            >
              {name === "Sports hall" ? (
                <>
                  <span className="scene-prefix">Sports hall</span>
                  <span className="mobile-preview">Hall</span>
                </>
              ) : (
                name
              )}
            </button>
          ))}
        </div>
        <div className="lab-tabs view-tabs" data-view={view}>
          {(["3d", "2d"] as const).map((value) => (
            <button
              key={value}
              aria-pressed={view === value}
              disabled={
                !state || flying || (value === "3d" && !state.available3D)
              }
              onClick={() => {
                select(scene);
                handle.current?.update({ view: value });
              }}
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
          onClick={() => {
            select(scene);
            if (flying) handle.current?.flight.stop();
            else handle.current?.flight.play();
          }}
        >
          {flying ? (
            <>
              <Square size={14} />
              Stop flight
            </>
          ) : (
            <>
              <HeaderIcon name="play" size={15} />
              {narrow ? "Fly the lap (preview)" : "Fly the lap"}
            </>
          )}
        </button>
        <a className="preview-label" href="/docs/events#events">
          Preview
        </a>
        <code>
          <span>{view === "2d" ? "initialView" : "scene3D"}</span>
          {": "}
          <span className="scene-name">
            {JSON.stringify(view === "2d" ? "2d" : scene)}
          </span>
          ,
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
            <div className="hero-art" aria-hidden="true" />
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
              <span className="way-art" aria-hidden="true" />
              <div>
                <strong>{title}</strong>
                {description}
              </div>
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
              <span className={image}>
                <img alt="" src={images[image]} />
              </span>
              <div>
                <strong>{title}</strong>
                {description}
              </div>
            </a>
          ))}
        </div>
        <a className="lab-button all-examples" href="/develop">
          All examples
        </a>
      </section>
    </>
  );
}
