import { useState } from "react";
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
    href: "/develop?recipe=embed",
  },
  {
    image: screen,
    title: "Event screen",
    text: "Flies laps by itself between heats. Nobody has to touch it.",
    setting: "flyThrough.autoplay: true",
    category: "Run an event",
    preview: true,
    href: "/develop?recipe=flight",
  },
  {
    image: live,
    title: "Livestream overlay",
    text: "Only the course, on top of your video.",
    setting: 'presentation: "transparent"',
    category: "Run an event",
    href: "/develop?recipe=livestream",
  },
  {
    image: brief,
    title: "Pilot briefing",
    text: "A numbered plan that pilots check on their phone.",
    setting: "showObstacleNumbers: true",
    category: "Run an event",
    href: "/develop?recipe=briefing",
  },
  {
    image: club,
    title: "Club website",
    text: "This week's indoor layout, next to the practical details.",
    setting: 'scene3D: "hall"',
    category: "Show a track",
    href: playgroundPath("harbour", { initialView: "3d", scene3D: "hall" }),
  },
  {
    image: custom,
    title: "Your own flight controls",
    text: "Speed, timeline and camera in the style of your site.",
    setting: "showViewControls: false",
    category: "Build a tool",
    preview: true,
    href: "/playground?tab=controls",
  },
  {
    image: season,
    title: "Season overview",
    text: "One viewer that switches between tracks.",
    setting: "viewer.setSource()",
    category: "Build a tool",
    href: "/develop?recipe=controls",
  },
  {
    image: analysis,
    title: "Track analysis",
    text: "Climb, length and obstacle order next to the course.",
    setting: "@trackdraw/schema",
    category: "Build a tool",
    href: "/docs/snapshots",
  },
  {
    image: hero,
    title: "Event header",
    text: "The course floats over your own background.",
    setting: 'presentation: "transparent"',
    category: "Show a track",
    href: "/develop?recipe=hero",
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
              <a key={card.title} href={card.href}>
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

const overlay = {
  presentation: "transparent",
  showResetControl: false,
} as const;
const sample = "breakwater.snapshot.json";
const overlayFiles = snippets(overlay, true);
const source = (code: string) =>
  code.replace("./track.snapshot.json", "/" + sample);
const overlayCss = `html, body {
  margin: 0;
  background: transparent;
}
#track {
  position: fixed;
  right: 40px;
  bottom: 120px;
  width: 560px;
  height: 340px;
}`;
export function Livestream() {
  return (
    <main className="portal-width sample-page overlay-example">
      <div className="gallery-back">
        <a href="/develop">Examples</a>
      </div>
      <div className="overlay-intro">
        <div>
          <h1>Livestream overlay</h1>
          <p>
            Only the course, on top of your video. Ready as a browser source in
            OBS.
          </p>
        </div>
        <a
          className="sample-button primary"
          href={playgroundPath("breakwater", overlay)}
        >
          Open in Playground
        </a>
      </div>
      <img src={live} alt="Track over a livestream" />
      <div className="overlay-guide">
        <div>
          <h2>Why it is set up like this</h2>
          {[
            ["Transparent", "Your video stays visible around the course."],
            ["No buttons", "Nobody can click on a stream."],
            ["Fixed size", "OBS crops nothing when the scene changes."],
          ].map(([title, text]) => (
            <div key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          ))}
          <h2>Install</h2>
          <ExampleCode files={{ "": "npm install @trackdraw/viewer@1.3.0" }} />
          <p>
            Works with the version on npm. Save the sample track in your public
            folder.
          </p>
          <button
            className="sample-button"
            onClick={() =>
              downloadFile(
                new Blob(
                  [
                    JSON.stringify(
                      projects.find((p) => p.id === "breakwater")!.snapshot
                    ),
                  ],
                  { type: "application/json" }
                ),
                sample
              )
            }
          >
            <HeaderIcon name="file" size={16} />
            Download the sample track
          </button>
        </div>
        <div>
          <h3>Viewer</h3>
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
          <h3>Your page</h3>
          <p>Markup and styles belong to your site, not to the SDK.</p>
          <ExampleCode
            files={{
              "overlay.html":
                '<div id="track"></div>\n<script type="module" src="/overlay.js"></script>',
            }}
          />
          <ExampleCode files={{ "overlay.css": overlayCss }} />
        </div>
      </div>
    </main>
  );
}
