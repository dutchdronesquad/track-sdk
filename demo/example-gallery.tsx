import { useMemo, useState } from "react";
import { Screen, useViewer } from "./portal-viewer";
import { Playback } from "./portal-explorer";
import { analyse, setups, viewerScript } from "./example-setups";
import { HeaderIcon } from "./header-icon";
import { ExampleCode } from "./example-panels";
import { playgroundPath, snippets } from "./portal-model";
import { downloadFile } from "./examples";
import { projects } from "./race-event/model";
import race from "./assets/portal/sh-race.webp";
import article from "./assets/portal/sh-article.webp";
import screen from "./assets/portal/sh-screen.webp";
import live from "./assets/portal/sh-live.webp";
import brief from "./assets/portal/sh-brief.webp";
import club from "./assets/portal/sh-club.webp";
import custom from "./assets/portal/sh-custom.webp";
import season from "./assets/portal/sh-season.webp";
import analysis from "./assets/portal/sh-analysis.webp";
import hero from "./assets/portal/sh-hero.webp";
import "./playground.css";
import "./example-gallery.css";

const filters = [
  "All",
  "Show a track",
  "Run an event",
  "Build a tool",
] as const;
const cards = [
  {
    image: article,
    title: "Blog article",
    text: "A course between two paragraphs, like a picture you can turn.",
    setting: "showRaceLineCurtain: false",
    category: "Show a track",
    id: "article",
  },
  {
    image: screen,
    title: "Event screen",
    text: "Flies laps by itself between heats. Nobody has to touch it.",
    setting: "flyThrough.autoplay: true",
    category: "Run an event",
    preview: true,
    id: "screen",
  },
  {
    image: live,
    title: "Livestream overlay",
    text: "Only the course, on top of your video.",
    setting: 'presentation: "transparent"',
    category: "Run an event",
    id: "livestream",
  },
  {
    image: brief,
    title: "Pilot briefing",
    text: "A numbered plan that pilots check on their phone.",
    setting: "showObstacleNumbers: true",
    category: "Run an event",
    id: "briefing",
  },
  {
    image: club,
    title: "Club website",
    text: "This week's indoor layout, next to the practical details.",
    setting: 'scene3D: "hall"',
    category: "Show a track",
    id: "club",
  },
  {
    image: custom,
    title: "Your own flight controls",
    text: "Speed, timeline and camera in the style of your site.",
    setting: "showViewControls: false",
    category: "Build a tool",
    preview: true,
    id: "custom",
  },
  {
    image: season,
    title: "Season overview",
    text: "One viewer that switches between tracks.",
    setting: "viewer.setSource()",
    category: "Build a tool",
    id: "season",
  },
  {
    image: analysis,
    title: "Track analysis",
    text: "Climb, length and obstacle order next to the course.",
    setting: "@trackdraw/schema",
    category: "Build a tool",
    id: "analysis",
  },
  {
    image: hero,
    title: "Event header",
    text: "The course floats over your own background.",
    setting: 'presentation: "transparent"',
    category: "Show a track",
    id: "hero",
  },
] as const;
export function Gallery() {
  const [filter, set] = useState<(typeof filters)[number]>("All");
  return (
    <main className="portal-width sample-page gallery">
      <h1>Start from a finished page</h1>
      <p>
        Copy the page, the styles and the viewer settings. Or open the settings
        in the Playground.
      </p>
      <section className="featured-race">
        <a
          className="gallery-picture"
          href="/integrations/race-event?view=Frontend"
        >
          <img src={race} alt="Race event website" />
        </a>
        <div>
          <h2>Race event website</h2>
          <p>
            Schedule, qualifying and final on one page. The organiser publishes
            the track, and visitors fly it before the race.
          </p>
          <ul>
            {[
              "Laravel, Inertia and React",
              "Works when TrackDraw is down",
              "Requests are simulated",
            ].map((text) => (
              <li key={text}>
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
                {text}
              </li>
            ))}
          </ul>
          <div className="sample-links">
            <a
              className="sample-button primary"
              href="/integrations/race-event?view=Frontend"
            >
              Open the example
            </a>
            <a
              className="sample-button"
              href="/integrations/race-event?view=Backend"
            >
              Get the code
            </a>
          </div>
        </div>
      </section>
      <section>
        <div className="gallery-heading">
          <h2>Nine more pages</h2>
          <div role="group" aria-label="Filter examples">
            {filters.map((name, i) => (
              <button
                key={name}
                aria-pressed={name === filter}
                onClick={() => set(name)}
              >
                <span>{name}</span>
                <span>{["All", "Show", "Event", "Tool"][i]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="gallery-grid">
          {cards
            .filter((c) => filter === "All" || filter === c.category)
            .map((card) => (
              <a
                key={card.title}
                href={
                  card.id === "livestream"
                    ? "/develop?recipe=livestream"
                    : "/develop?example=" + card.id
                }
              >
                <span className="gallery-picture">
                  {card.image === brief ? (
                    <span className="brief-phone">
                      <img src={brief} alt="" />
                    </span>
                  ) : (
                    <img src={card.image} alt="" />
                  )}
                </span>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
                <div>
                  <code>{card.setting}</code>
                  {"preview" in card && (
                    <>
                      &nbsp; <span>Preview</span>
                    </>
                  )}
                </div>
              </a>
            ))}
        </div>
      </section>
    </main>
  );
}

const overlay = setups.livestream.options;
const sample = "breakwater.snapshot.json";
const overlayFiles = snippets(overlay, true);
const source = (code: string) =>
  code.replace("./track.snapshot.json", "/" + sample);
const overlayCss = setups.livestream.css;
type Card = (typeof cards)[number];
type Project = (typeof projects)[number];

function ExamplePreview({
  card,
  track,
  select,
}: {
  card: Card;
  track: Project;
  select: (p: Project) => void;
}) {
  const { id } = card;
  const options = setups[id].options;
  const initial = id === "season" ? projects[1] : track;
  const settings = useMemo(
    () => ({ ...options, source: initial.snapshot }),
    [initial, options]
  );
  const viewer = useViewer(settings);
  const { host, state, error, handle } = viewer;
  return (
    <section className={"host-preview host-" + id} aria-label="Live example">
      {id === "season" && (
        <label>
          Round{" "}
          <select
            value={track.id}
            disabled={!state}
            onChange={async (event) => {
              const next = projects.find((p) => p.id === event.target.value)!;
              if (await handle.current?.setSource(next.snapshot)) select(next);
            }}
          >
            {[projects[1], projects[0]].map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {id === "article" && <p>Follow the line past the first gate.</p>}
      {id === "club" && <p>Club night · Thursday at 19:00</p>}
      {id === "hero" && <h2>Lowland Open</h2>}
      <Screen host={host} state={state} error={error} />
      {id === "article" && <p>Watch the turn into the finish.</p>}
      {id === "analysis" && <output>{analyse(track.snapshot)}</output>}
      {id === "custom" && <Playback viewer={viewer} options={options} />}
    </section>
  );
}
export function GalleryDetail({ id }: { id: string }) {
  const card = cards.find((c) => c.id === id);
  if (!card) return <Gallery />;
  return <Detail key={id} card={card} />;
}
function Detail({ card }: { card: Card }) {
  const { id } = card;
  const isOverlay = id === "livestream";
  const [active, activate] = useState(false);
  const setup = setups[id];
  const preview = "preview" in card;
  const [track, select] = useState(projects[1]);
  const files = id === "season" ? [projects[1], projects[0]] : [track];
  const markup =
    "markup" in setup
      ? setup.markup.replace(
          'value="' + track.id + '"',
          'value="' + track.id + '" selected'
        )
      : '<div id="track"></div>';
  return (
    <main className="portal-width sample-page overlay-example">
      <div className="gallery-back">
        <a href="/develop">Examples</a>
      </div>
      <div className="overlay-intro">
        <div>
          <h1>{card.title}</h1>
          <p>
            {isOverlay
              ? "Only the course, on top of your video. Ready as a browser source in OBS."
              : card.text}
          </p>
        </div>
        <a
          className="sample-button primary"
          href={playgroundPath(track.id, setup.options)}
        >
          Open in Playground
        </a>
      </div>
      {isOverlay && !active ? (
        <button
          className="overlay-poster"
          aria-label="Try the live overlay"
          onClick={() => activate(true)}
        >
          <img src={live} alt="Track over a livestream" />
        </button>
      ) : (
        <ExamplePreview card={card} track={track} select={select} />
      )}
      <div className="overlay-guide">
        <div>
          <h2>Why it is set up like this</h2>
          {setup.reasons.map(([title, text]) => (
            <div key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          ))}
          <h2>Install</h2>
          {preview && (
            <p>
              Preview build required. Clone{" "}
              <a href="https://github.com/dutchdronesquad/track-sdk">
                track-sdk
              </a>{" "}
              alongside your app and run <code>npm ci</code> there. Then run
              this in your app.
            </p>
          )}
          <ExampleCode
            files={{
              "": preview
                ? "npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer"
                : "npm install @trackdraw/viewer@1.3.0" +
                  (id === "analysis" ? " @trackdraw/schema@1.3.0" : ""),
            }}
          />
          <p>
            {preview
              ? "Save the sample track in your public folder."
              : "Works with the version on npm. Save the sample track in your public folder."}
          </p>
          {files.map((file) => (
            <button
              key={file.id}
              className="sample-button"
              onClick={() =>
                downloadFile(
                  new Blob([JSON.stringify(file.snapshot)], {
                    type: "application/json",
                  }),
                  file.id + ".snapshot.json"
                )
              }
            >
              <HeaderIcon name="file" size={16} />
              {files.length > 1
                ? "Download " + file.title
                : "Download the sample track"}
            </button>
          ))}
        </div>
        <div>
          <h3>Viewer</h3>
          {isOverlay ? (
            <ExampleCode
              copyPrefix={
                overlayFiles.JavaScript.split("const viewer")[0] +
                'import "./overlay.css";\n'
              }
              files={{
                JavaScript: `const viewer = await mountTrack("#track", {
  source: "/breakwater.snapshot.json",
  presentation: "transparent",
  showResetControl: false,
});`,
                React: source(overlayFiles.React),
                HTML: source(overlayFiles.HTML)
                  .replace('style="height: 480px"', "")
                  .replace("<div", "<style>" + overlayCss + "</style>\n<div"),
              }}
            />
          ) : (
            <ExampleCode files={{ "viewer.js": viewerScript(id, track.id) }} />
          )}
          <h3>Your page</h3>
          <p>Markup and styles belong to your site, not to the SDK.</p>
          {isOverlay ? (
            <ExampleCode
              files={{
                "overlay.html":
                  '<div id="track"></div>\n<script type="module" src="/overlay.js"></script>',
              }}
            />
          ) : (
            <ExampleCode
              files={{
                "index.html":
                  '<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="stylesheet" href="/page.css">\n' +
                  markup +
                  '\n<script type="module" src="/viewer.js"></script>',
              }}
            />
          )}
          <ExampleCode
            files={
              isOverlay
                ? { "overlay.css": overlayCss }
                : { "page.css": setup.css }
            }
          />
        </div>
      </div>
    </main>
  );
}
