import sampleTrack from "./assets/portal/qs-light.webp";
import { Snapshots, Archives } from "./data-guides";
import { Backend, LivePinned, RestApi } from "./backend-guides";
import { CustomControls, Methods, Events } from "./control-guides";
import {
  Configuration,
  Frameworks,
  Scenes,
  LoadingTracks,
  Transparent,
} from "./viewer-guides";
import { useEffect, useState } from "react";
import { guides, pages, guideUrl, type Guide } from "./guides";
import { Portal } from "./portal-shell";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { quickStart } from "./portal-model";
import { downloadSample } from "./examples";
import { Code } from "./portal-viewer";
const { track, playground, code } = quickStart;
function Sample() {
  return (
    <button className="lab-button" onClick={() => downloadSample(track.design)}>
      <Download size={16} />
      Download sample JSON
    </button>
  );
}
function Heading({ page, index }: { page: Guide; index: number }) {
  const [id, label] = guides[page].sections[index];
  return (
    <h2 id={id}>
      {page === "quick-start" && <span>{index + 1}</span>}
      {label}
    </h2>
  );
}
function QuickStart() {
  return (
    <div className="quick-start">
      <section className="steps">
        <Heading page="quick-start" index={0} />
        <p>
          In an empty folder with Node.js 24 and npm, install the viewer and a
          local development server.
        </p>
        <Code
          value={
            "npm init -y\nnpm install @trackdraw/viewer@1.3.0\nnpm install -D vite@8"
          }
        />
        <Heading page="quick-start" index={1} />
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
        <Heading page="quick-start" index={2} />
        <p>
          Create <code>main.js</code> in the same folder. Import the viewer
          stylesheet so the controls render correctly.
        </p>
        <Code value={code} />
        <Heading page="quick-start" index={3} />
        <Code value="npx vite" />
        <p>
          Open the local URL printed by Vite. You should see the flight circuit.
          Try the 2D switch, or{" "}
          <a href={playground}>customise the scene in the playground</a>.
        </p>
      </section>
      <div className="quick-result">
        <h3>Example viewer</h3>
        <div className="quick-picture">
          <img src={sampleTrack} alt="Sample track in the 3D viewer" />
        </div>
        <p>
          Nothing there? Check that the file opens in your browser and that the
          element has a height.
        </p>
        <a href="/docs/troubleshooting">More causes</a>
        <h3>Next</h3>
        <a href={playground}>Change it in the Playground</a>
        <a href="/docs/frameworks">Use it in React, Vue or Svelte</a>
        <a href="/docs/loading-tracks">Fetch tracks from your server</a>
      </div>
    </div>
  );
}
function Troubleshooting() {
  return (
    <section>
      <Heading page="troubleshooting" index={0} />
      <p>
        Give the container a height before mounting. Open the snapshot URL in
        your browser and check that it returns JSON. If the file loads but the
        controls look wrong, check the{" "}
        <a href="/docs/quick-start#mount">stylesheet import</a>.
      </p>
      <Heading page="troubleshooting" index={1} />
      <p>
        Switch to 3D and wait for the camera. Check{" "}
        <a href="/docs/events#state">getState()</a> for flight availability
        before starting playback.
      </p>
      <Heading page="troubleshooting" index={2} />
      <p>
        The <a href="/docs/quick-start">Quick start</a> uses npm version 1.3.0
        of the viewer. For commands, events and server integrations, follow the{" "}
        <a href="/docs/events#events">SDK preview setup</a>.
      </p>
    </section>
  );
}
const legacy: Record<string, Guide> = {
  install: "quick-start",
  snapshot: "quick-start",
  events: "events",
  backend: "backend",
};
function Overview() {
  useEffect(() => {
    function redirect() {
      const id = location.hash.slice(1);
      if (Object.hasOwn(legacy, id))
        location.replace(
          guideUrl(legacy[id]) + location.search + location.hash
        );
    }
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, []);
  return (
    <>
      <div className="docs-start">
        <div>
          <h2>Quick start</h2>
          <p>
            A real track on your own page in four steps. You do not need an
            account.
          </p>
          <div className="install-command">
            <pre>
              <span>npm</span> install @trackdraw/viewer@1.3.0
            </pre>
          </div>
          <div className="lab-actions">
            <a className="lab-button hot" href="/docs/quick-start">
              Start
            </a>
            <a href={playground}>Try it in the Playground first</a>
          </div>
        </div>
        <div className="quick-picture">
          <img src={sampleTrack} alt="" />
        </div>
      </div>
      <Heading page="overview" index={2} />
      <div className="lab-actions">
        {["javascript", "react", "vue", "svelte", "html"].map((id) => (
          <a key={id} className="lab-button" href={"/docs/frameworks#" + id}>
            {guides.frameworks.sections.find(([key]) => key === id)?.[1]}
          </a>
        ))}
      </div>
      <Heading page="overview" index={0} />
      <div className="docs-tasks">
        {[
          [
            "/docs/loading-tracks",
            "Load a track",
            "A URL, a file, an object or an archive",
          ],
          [
            "/docs/scenes",
            "Choose the scene and camera",
            "Daylight, hall, Sportpaleis Alkmaar or grid",
          ],
          [
            "/docs/custom-controls",
            "Build your own controls",
            "Buttons that follow the state of the viewer",
          ],
          [
            "/docs/backend",
            "Connect your backend",
            "API keys, projects and publishing",
          ],
          [
            "/docs/snapshots",
            "Read the track data",
            "Obstacles and Race Line without a viewer",
          ],
          [
            "/docs/troubleshooting",
            "Fix a problem",
            "Start from what you see on the page",
          ],
        ].map(([href, title, hint]) => (
          <a href={href} key={href}>
            <span>
              <strong>{title}</strong>
              <span>{hint}</span>
            </span>
            <ChevronRight size={17} aria-hidden />
          </a>
        ))}
      </div>
      <Heading page="overview" index={1} />
      <div className="docs-lookup">
        {[
          ["/docs/configuration", "Configuration", "Every setting and default"],
          ["/docs/methods", "Methods", "mountTrack() to destroy()"],
          ["/docs/events", "Events and state", "on() and getState()"],
          [
            "/docs/troubleshooting#versions",
            "Versions",
            "npm, preview and planned",
          ],
        ].map(([href, title, hint]) => (
          <div key={href}>
            <a href={href}>{title}</a>
            <p>{hint}</p>
          </div>
        ))}
      </div>
    </>
  );
}
const articles = {
  overview: Overview,
  "quick-start": QuickStart,
  frameworks: Frameworks,
  configuration: Configuration,
  "loading-tracks": LoadingTracks,
  scenes: Scenes,
  transparent: Transparent,
  "custom-controls": CustomControls,
  methods: Methods,
  events: Events,
  backend: Backend,
  "live-or-pinned": LivePinned,
  "rest-api": RestApi,
  snapshots: Snapshots,
  archives: Archives,
  troubleshooting: Troubleshooting,
};
export function Docs({ page }: { page: Guide }) {
  const [expanded, setExpanded] = useState(false);
  const { title, description, sections } = guides[page];
  const Article = articles[page];
  const showContents =
    sections.length >= 3 &&
    !["overview", "configuration", "quick-start", "troubleshooting"].includes(
      page
    );
  return (
    <Portal page="/docs">
      <main className={"portal-width guide" + (showContents ? " long" : "")}>
        <aside>
          <button
            aria-label={"Docs " + title}
            aria-controls="docs-menu"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <span>
              <span>Docs</span>&nbsp; <strong>{title}</strong>
            </span>
            <ChevronDown size={18} aria-hidden />
          </button>
          <nav id="docs-menu" aria-label="Docs">
            {pages.map((key, i) => {
              const guide = guides[key];
              return (
                <div key={key}>
                  {guide.group &&
                    guide.group !== guides[pages[i - 1]].group && (
                      <strong>{guide.group}</strong>
                    )}
                  <a
                    href={guideUrl(key)}
                    aria-current={page === key ? "page" : undefined}
                  >
                    {guide.title}
                  </a>
                </div>
              );
            })}
            <a href="/docs/troubleshooting#versions">Versions</a>
          </nav>
        </aside>
        <article
          className={
            page === "overview"
              ? "overview"
              : page === "configuration"
                ? "lab-docs settings-page"
                : "lab-docs"
          }
        >
          <h1>{page === "overview" ? "Docs" : title}</h1>
          <p>{description}</p>
          <Article />
        </article>
        {showContents && (
          <nav aria-label="On this page">
            <strong>On this page</strong>
            {sections.map(([id, label]) => (
              <a key={id} href={"#" + id}>
                {label}
              </a>
            ))}
          </nav>
        )}
      </main>
    </Portal>
  );
}
