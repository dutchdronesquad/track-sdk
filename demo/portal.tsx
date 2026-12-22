import { useEffect, type ReactNode } from "react";
import { Download } from "lucide-react";
import { useNarrow } from "./portal-settings";
import { quickStart, wideCamera, narrowCamera } from "./portal-model";
import { DemoNavigation } from "./navigation";
import logo from "./assets/trackdraw-logo-color-lightbg.svg";
import darkLogo from "./assets/trackdraw-logo-color-darkbg.svg";
import hero from "./assets/course/hero.svg";
import heroDark from "./assets/course/hero-dk.svg";
import mobileHero from "./assets/course/hero-p.svg";
import mobileHeroDark from "./assets/course/hero-p-dk.svg";
import ways from "./assets/course/ways.svg";
import waysDark from "./assets/course/ways-dk.svg";
import { downloadSample } from "./examples";
import { Screen, Code, useViewer } from "./portal-viewer";
import "./portal.css";
import "./developers.css";

const github = "https://github.com/dutchdronesquad/track-sdk";
const links = [
  { href: "/playground", label: "Playground" },
  { href: "/cms", label: "Integrations" },
  { href: "/develop", label: "Examples" },
  { href: "/docs", label: "Docs" },
];
const { track, preview, playground, code } = quickStart;
const mobilePreview = { ...preview, camera3D: narrowCamera };
const desktopPreview = { ...preview, camera3D: wideCamera };
const tools = [
  [
    playground,
    "Embed a track",
    "Choose a scene and copy the settings for your site.",
  ],
  [
    "/explorer",
    "Build your own controls",
    "Try camera and flight commands and inspect the events.",
  ],
  [
    "/cms",
    "Connect your backend",
    "Compare a saved race layout with a live project.",
  ],
  [
    "/develop",
    "Explore examples",
    "See how a track fits into a pilot briefing or event screen.",
  ],
];

function Sample() {
  return (
    <button className="lab-button" onClick={() => downloadSample(track.design)}>
      <Download size={16} />
      Download sample JSON
    </button>
  );
}
export function Home() {
  const narrow = useNarrow();
  const viewer = useViewer(narrow ? mobilePreview : desktopPreview);
  return (
    <>
      <section className="course-hero">
        <picture>
          <source
            media="(max-width: 700px) and (prefers-color-scheme: dark)"
            srcSet={mobileHeroDark}
          />
          <source media="(max-width: 700px)" srcSet={mobileHero} />
          <source media="(prefers-color-scheme: dark)" srcSet={heroDark} />
          <img alt="" src={hero} />
        </picture>
        <div className="portal-width">
          <h1>Put a race track in your own site or app</h1>
          <p>
            Show TrackDraw courses in 2D and 3D. Start with the built-in
            controls or connect your own buttons to the viewer.
          </p>
          <div className="lab-actions">
            <a className="lab-button hot" href={playground}>
              Open playground
            </a>
            <a href="/docs" className="lab-button">
              Quick start
            </a>
          </div>
        </div>
      </section>
      <section
        className="portal-width live-demo"
        aria-label="Interactive track"
      >
        <div className="course-gate">
          <Screen
            host={viewer.host}
            error={viewer.error}
            state={viewer.state}
          />
        </div>
        <div className="embed-guide">
          <div>
            <h2>Try the flight circuit</h2>
            <p>
              Switch to 2D for a map or fly a lap in 3D. Open this same track in
              the playground to change the scene and controls.
            </p>
            <div className="lab-actions">
              <a className="lab-button hot" href={playground}>
                Open playground
              </a>
              <a className="lab-button" href="/docs">
                Quick start
              </a>
            </div>
            <p>
              Flight controls use the <a href="/docs#events">SDK preview</a>.
              The starter code loads the same course with viewer 1.3.0.
            </p>
          </div>
          <Code value={code} />
        </div>
      </section>
      <section className="course-ways">
        <div className="portal-width">
          <h2>Four ways to get started</h2>
          <picture>
            <source media="(prefers-color-scheme: dark)" srcSet={waysDark} />
            <img src={ways} loading="lazy" alt="" width="1440" height="340" />
          </picture>
          <div>
            {tools.map(([href, title, text]) => (
              <a key={href} href={href}>
                <strong>{title}</strong>
                {text}
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="course-night">
        <div className="portal-width">
          <h2>From TrackDraw to your page</h2>
          <p>
            Start with the sample track or export a viewer snapshot from
            TrackDraw Studio.
          </p>
          <div className="lab-actions">
            <Sample />
            <a href="/docs" className="lab-button hot">
              Follow the quick start
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

export function Docs() {
  return (
    <main className="portal-width guide">
      <aside aria-label="Developer guide">
        <strong>Getting started</strong>
        <a href="#install">Quick start</a>
        <a href="/playground">Configuration</a>
        <strong>Take control</strong>
        <a href="#events">Commands &amp; events</a>
        <a href="/explorer">API explorer</a>
        <strong>Integrations</strong>
        <a href="#backend">Backend</a>
        <a href="/develop">Examples</a>
      </aside>
      <div className="lab-docs">
        <section id="install">
          <h1>Quick start</h1>
          <p>
            Run a 3D track on your own page with <code>@trackdraw/viewer</code>{" "}
            1.3.0. The sample works without a TrackDraw account or API key.
          </p>
          <h2>1. Create a project</h2>
          <p>
            In an empty folder with Node.js 24 and npm, install the viewer and a
            local development server.
          </p>
          <Code
            value={
              "npm init -y\nnpm install @trackdraw/viewer@1.3.0\nnpm install -D vite@8"
            }
          />
          <h2>2. Add the track and page</h2>
          <p>
            Save <code>track.snapshot.json</code> in the project folder. Next to
            it, create <code>index.html</code> with a height for the viewer.
          </p>
          <Sample />
          <Code
            value={
              '<!doctype html>\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>My track</title>\n<div id="track" style="height: 480px"></div>\n<script type="module" src="./main.js"></script>'
            }
          />
          <h2>3. Mount the viewer</h2>
          <p>
            Create <code>main.js</code> in the same folder. Import the viewer
            stylesheet so the controls render correctly.
          </p>
          <Code value={code} />
          <h2>4. Run locally</h2>
          <Code value="npx vite" />
          <p>
            Open the local URL printed by Vite. You should see the flight
            circuit. Try the 2D switch, or{" "}
            <a href={playground}>customise the scene in the playground</a>.
          </p>
        </section>
        <section id="events">
          <h2>Commands &amp; events</h2>
          <p>
            <strong>SDK preview.</strong> Camera commands, flight events and the
            backend example below require the development build. Clone{" "}
            <a href={github}>track-sdk</a>, run <code>npm ci</code> on main and
            install the built packages in your example folder using their local
            paths.
          </p>
          <Code value="npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer" />
          <p>
            Use the viewer handle to control the camera and flight. Wait for
            cameraReady and flightAvailable in 3D. Seeking pauses at a fraction
            between 0 and 1.
          </p>
          <Code
            value={
              'const play = document.createElement("button");\nplay.textContent = "Play";\nplay.onclick = () => viewer.flight.play();\nconst sync = state => {\n  play.disabled = !state.cameraReady || !state.flightAvailable;\n};\nsync(viewer.getState());\nconst off = viewer.on("statechange", sync);\ndocument.querySelector("#track").after(play);\n\n// On teardown\n// off();\n// viewer.destroy();'
            }
          />
          <p>
            Listen for viewchange, scenechange and camerachange. Flight events
            include flightstart, flightpause, flightresume, flightprogress,
            flightstop and flightend. Only natural completion emits flightend.
          </p>
          <a href="/explorer">Try the commands →</a>
        </section>
        <section id="backend">
          <h2>Backend integration</h2>
          <p>
            Use the same <a href="#events">SDK preview build</a> and the server
            entry in an authenticated backend. Select a project after checking
            CMS permissions. The API key and team selection stay on the server.
          </p>

          <Code
            value={
              'import { createTrackDrawClient, resolvePresentation } from "@trackdraw/viewer/server";\nimport { parsePresentation } from "@trackdraw/schema/presentation";\n\nconst client = createTrackDrawClient({\n  apiKey: process.env.TRACKDRAW_API_KEY,\n  teamId: process.env.TRACKDRAW_TEAM_ID,\n});\nconst page = await client.projects.list({ limit: 25 });\nconst record = parsePresentation(savedEvent.presentation);\nconst options = await resolvePresentation(record, {\n  project: client.projects.viewerSnapshot,\n  snapshot: id => eventStorage.loadSnapshot(id),\n});'
            }
          />
          <p>
            Return only the resolved options for an authorized event. Pin the
            approved snapshot in event storage to keep it unchanged. A live link
            can expose unpublished changes.
          </p>
          <Code
            value={
              '// Return the resolved options from the authorized event route.\nreturn Response.json(options, { headers: { "Cache-Control": "no-store" } });'
            }
          />
          <Code
            value={
              '// Frontend with the same mountTrack import as above\nconst response = await fetch("/events/final/viewer");\nif (!response.ok) throw new Error("Track unavailable");\nconst viewer = await mountTrack("#track", await response.json());'
            }
          />
          <a href="/cms">Compare both policies →</a>
        </section>
      </div>
    </main>
  );
}
export function Portal({
  page,
  children,
}: {
  page: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [page]);
  return (
    <div className={page !== "/cms" ? "portal reading" : "portal"}>
      <header className="portal-nav">
        <div className="portal-width">
          <a className="portal-brand" href="/">
            <picture>
              <source media="(prefers-color-scheme: dark)" srcSet={darkLogo} />
              <img src={logo} width="134" height="26" alt="TrackDraw" />
            </picture>
            <span>Developers</span>
          </a>
          <DemoNavigation
            breakpoint={1040}
            label="Developer navigation"
            links={links.map((item) => ({
              ...item,
              current:
                item.href === page ||
                (page === "/explorer" && item.href === "/playground"),
            }))}
          />
        </div>
      </header>
      {children}
      <footer className="portal-width lab-between">
        <span>Made by the people behind TrackDraw Studio</span>
        <div className="lab-actions">
          <a href="/showcase">Showcase</a>
          <a href="https://www.npmjs.com/package/@trackdraw/viewer">npm</a>
          <a href={github}>GitHub ↗</a>
        </div>
      </footer>
    </div>
  );
}
