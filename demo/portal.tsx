import { useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Braces,
  Database,
  BookOpen,
} from "lucide-react";
import { Playground } from "./portal-playground";
import { Explorer } from "./portal-explorer";
import { Cms } from "./portal-cms";
import { layouts, snippets } from "./portal-model";
import { DemoNavigation } from "./navigation";
import logo from "./assets/trackdraw-logo-color-darkbg.svg";
import { downloadSample, sampleSnapshot } from "./examples";
import { Screen, Code, CopyButton, useViewer } from "./portal-viewer";
import "./portal.css";

const github = "https://github.com/dutchdronesquad/track-viewer";
const links = [
  { href: "/playground", label: "Playground" },
  { href: "/explorer", label: "API explorer" },
  { href: "/cms", label: "CMS demo" },
  { href: "/develop", label: "Examples" },
  { href: "/docs", label: "Docs" },
  { href: "/showcase", label: "Showcase" },
];
const install = "npm install @trackdraw/viewer";
const homeOptions = {
  source: sampleSnapshot(layouts[1].design),
  presentation: "transparent",
  show3DAxes: false,
  showResetControl: false,
  theme: "light",
} as const;
const tools = [
  {
    icon: SlidersHorizontal,
    title: "Configure a viewer",
    text: "Choose a scene and controls, then copy the code.",
    url: "/playground",
  },
  {
    icon: Braces,
    title: "Build your own controls",
    text: "Run commands and watch the viewer respond.",
    url: "/explorer",
  },
  {
    icon: Database,
    title: "Connect a CMS",
    text: "Compare a fixed race layout with a live project.",
    url: "/cms",
  },
];
function Home() {
  const viewer = useViewer(homeOptions);
  return (
    <>
      <section className="portal-hero">
        <div className="portal-width hero-layout">
          <div>
            <div className="lab-caption">
              TRACKDRAW SDK &nbsp; / &nbsp; DEVELOPER PREVIEW
            </div>
            <h1>
              Bring the track
              <br />
              to <em>your site.</em>
            </h1>
            <p>
              Embed an interactive FPV race track. Let pilots explore the gates,
              fly a lap or switch layouts on race day.
            </p>
            <div className="lab-actions">
              <a className="lab-button hot" href="/playground">
                Open playground <ArrowRight size={18} />
              </a>
              <a href="/docs" className="lab-button">
                <BookOpen size={17} />
                Quick start
              </a>
            </div>
          </div>
          <div className="hero-embed">
            <Screen
              host={viewer.host}
              error={viewer.error}
              state={viewer.state}
            />
            <div className="hero-legend">
              <span>
                {viewer.state?.view === "3d"
                  ? "Drag to orbit · Scroll to zoom"
                  : "Track overview"}
              </span>
              <button
                className="lab-button"
                disabled={!viewer.state?.cameraReady}
                onClick={() => viewer.handle.current?.camera.reset()}
              >
                <RotateCcw size={15} /> Reset
              </button>
            </div>
          </div>
        </div>
      </section>
      <div className="portal-width home-routes">
        {tools.map(({ icon: Icon, title, text, url }, index) => (
          <a key={url} href={url}>
            <div>
              <Icon size={22} />
              <span>0{index + 1}</span>
            </div>
            <h2>
              {title} <ArrowUpRight size={18} />
            </h2>
            <p>{text}</p>
          </a>
        ))}
      </div>
      <div className="portal-width package-row">
        <code>{install}</code>
        <CopyButton text={install} label="Copy install command" />
      </div>
    </>
  );
}
function Docs() {
  return (
    <main className="portal-width lab-main">
      <header>
        <h1>Developer guide</h1>
      </header>
      <div className="lab-layout">
        <aside className="lab-form">
          <a href="#install">Quick start</a>
          <a href="#events">Commands &amp; events</a>
          <a href="#backend">Backend &amp; CMS</a>
          <a href="/develop">Integration examples ↗</a>
          <a href="/scenarios">Scenario tools ↗</a>
        </aside>
        <div className="lab-output lab-docs">
          <section id="install">
            <h2>Embed your first track</h2>
            <p>
              These examples follow the development build. Some APIs may be
              ahead of the published npm packages. Give the viewer a container
              with a height and serve the sample file next to your page.
            </p>
            <Code value={install} />
            <Code
              value={
                snippets({
                  initialView: "3d",
                  flyThrough: { showControls: false },
                }).JavaScript
              }
            />
            <button
              className="lab-button"
              onClick={() => downloadSample(layouts[0].design)}
            >
              <Download size={15} /> Sample JSON
            </button>
          </section>
          <section id="events">
            <h2>Commands &amp; events</h2>
            <p>
              Use the viewer handle to control the camera and flight. Wait for
              cameraReady and flightAvailable in 3D. Seeking pauses at a
              fraction between 0 and 1.
            </p>
            <Code
              value={
                'const off = viewer.on("statechange", state => {\n  console.log(state.cameraMode, state.progress);\n});\n\nconst play = document.createElement("button");\nplay.textContent = "Play";\nplay.onclick = () => viewer.flight.play();\nconst sync = state => {\n  play.disabled = !state.cameraReady || !state.flightAvailable;\n};\nsync(viewer.getState());\nviewer.on("statechange", sync);\ndocument.querySelector("#track").after(play);\n\n// On teardown\n// off();\n// viewer.destroy();'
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
            <h2>Backend &amp; CMS</h2>
            <p>
              Use the server entry in an authenticated backend. Select a project
              after checking CMS permissions. The API key and team selection
              stay on the server.
            </p>
            <Code value={"npm install @trackdraw/schema @trackdraw/viewer"} />
            <Code
              value={
                'import { createTrackDrawClient, resolvePresentation } from "@trackdraw/viewer/server";\nimport { parsePresentation } from "@trackdraw/schema/presentation";\n\nconst client = createTrackDrawClient({\n  apiKey: process.env.TRACKDRAW_API_KEY,\n  teamId: process.env.TRACKDRAW_TEAM_ID,\n});\nconst page = await client.projects.list({ limit: 25 });\nconst record = parsePresentation(savedEvent.presentation);\nconst options = await resolvePresentation(record, {\n  project: client.projects.viewerSnapshot,\n  snapshot: id => eventStorage.loadSnapshot(id),\n});'
              }
            />
            <p>
              Return only the resolved options for an authorized event. Pin the
              approved snapshot in event storage to keep it unchanged. A live
              link can expose unpublished changes.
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
      </div>
    </main>
  );
}
export function Portal({ page }: { page: string }) {
  const title = links.find((item) => item.href === page)?.label;
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    document.title = title
      ? title + " · TrackDraw Developers"
      : "TrackDraw Developers";
  }, [title]);
  return (
    <div className="portal">
      <header className="portal-nav">
        <div className="portal-width">
          <a className="portal-brand" href="/">
            <img src={logo} width="148" height="29" alt="TrackDraw" />{" "}
            <span>Developers</span>
          </a>
          <DemoNavigation
            breakpoint={1040}
            label="Developer navigation"
            links={links.map((item) => ({
              ...item,
              current: item.href === page,
            }))}
          />
        </div>
      </header>
      {page === "/playground" ? (
        <Playground />
      ) : page === "/explorer" ? (
        <Explorer />
      ) : page === "/cms" ? (
        <Cms />
      ) : page === "/docs" ? (
        <Docs />
      ) : (
        <main>
          <Home />
        </main>
      )}
      <footer className="portal-width lab-between">
        <span>Development build · Sample data · APIs may differ from npm</span>
        <div className="lab-actions">
          <a href="/scenarios">Scenario tools</a>
          <a href={github}>GitHub ↗</a>
        </div>
      </footer>
    </div>
  );
}
