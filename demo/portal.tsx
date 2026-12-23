import { useEffect, useState } from "react";
import { guides, pages, guideUrl, type Guide } from "./guides";
import { github, Portal } from "./portal-shell";
import { Download } from "lucide-react";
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
    <section className="steps">
      <Heading page="quick-start" index={0} />{" "}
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
        Save <code>track.snapshot.json</code> in the project folder. Next to it,
        create <code>index.html</code> with a height for the viewer.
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
  );
}
function Events() {
  return (
    <section>
      <Heading page="events" index={0} />
      <p>
        <strong>SDK preview.</strong> Camera commands, flight events and the
        backend example require the development build. Clone{" "}
        <a href={github}>track-sdk</a>, run <code>npm ci</code> on main and
        install the built packages in your example folder using their local
        paths.
      </p>
      <Code value="npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer" />
      <Heading page="events" index={1} />
      <p>
        Read the current state with <code>viewer.getState()</code> before
        subscribing to changes. Use the viewer handle to control the camera and
        flight. Wait for cameraReady and flightAvailable in 3D. Seeking pauses
        at a fraction between 0 and 1.
      </p>
      <Code
        value={
          'const play = document.createElement("button");\nplay.textContent = "Play";\nplay.onclick = () => viewer.flight.play();\nconst sync = state => {\n  play.disabled = !state.cameraReady || !state.flightAvailable;\n};\nsync(viewer.getState());\nconst off = viewer.on("statechange", sync);\ndocument.querySelector("#track").after(play);\n\n// On teardown\n// off();\n// viewer.destroy();'
        }
      />
      <Heading page="events" index={2} />
      <p>
        Listen for viewchange, scenechange and camerachange. Flight events
        include flightstart, flightpause, flightresume, flightprogress,
        flightstop and flightend. Only natural completion emits flightend.
      </p>
      <a href="/explorer">Try the commands →</a>
    </section>
  );
}
function Backend() {
  return (
    <section>
      <Heading page="backend" index={0} />
      <p>
        Use the same <a href="/docs/events">SDK preview build</a> and the server
        entry in an authenticated backend. Select a project after checking CMS
        permissions. The API key and team selection stay on the server.
      </p>

      <Code
        value={
          'import { createTrackDrawClient, resolvePresentation } from "@trackdraw/viewer/server";\nimport { parsePresentation } from "@trackdraw/schema/presentation";\n\nconst client = createTrackDrawClient({\n  apiKey: process.env.TRACKDRAW_API_KEY,\n  teamId: process.env.TRACKDRAW_TEAM_ID,\n});\nconst page = await client.projects.list({ limit: 25 });\nconst record = parsePresentation(savedEvent.presentation);\nconst options = await resolvePresentation(record, {\n  project: client.projects.viewerSnapshot,\n  snapshot: id => eventStorage.loadSnapshot(id),\n});'
        }
      />
      <Heading page="backend" index={1} />
      <p>
        Return only the resolved options for an authorized event. Pin the
        approved snapshot in event storage to keep it unchanged. A live link can
        expose unpublished changes.
      </p>
      <Code
        value={
          '// Return the resolved options from the authorized event route.\nreturn Response.json(options, { headers: { "Cache-Control": "no-store" } });'
        }
      />
      <Heading page="backend" index={2} />
      <p>
        Use the <a href="/docs/quick-start#mount">Quick start import</a> and
        replace the sample with your event endpoint.
      </p>
      <Code
        value={
          '// Frontend with the Quick start mountTrack import\nconst response = await fetch("/events/final/viewer");\nif (!response.ok) throw new Error("Track unavailable");\nconst viewer = await mountTrack("#track", await response.json());'
        }
      />
      <a href="/cms">Compare both policies →</a>
    </section>
  );
}
function Frameworks() {
  return (
    <section>
      <p>
        <a href="/docs/quick-start#snapshot">Download the sample</a> and serve
        it alongside your page. For JavaScript and React, install the viewer
        with npm.
      </p>
      {(["JavaScript", "React", "HTML"] as const).map((format, index) => (
        <div key={format}>
          <Heading page="frameworks" index={index} />
          <Code value={quickStart.starter[format]} />
        </div>
      ))}
    </section>
  );
}
function Configuration() {
  return (
    <section>
      <Heading page="configuration" index={0} />
      <p>
        Set <code>initialView</code> to <code>3d</code> to start in the scene.
        Choose <code>scene3D</code> for the environment and set the position and
        target in <code>camera3D</code>. Use <code>showCameraControls</code> for
        camera buttons and <code>showViewControls</code> for the 2D and 3D
        switch.
      </p>
      <Heading page="configuration" index={1} />
      <p>
        The translucent curtain shows how high the Race Line is above the floor.
        Set <code>showRaceLineCurtain</code> to <code>false</code> to hide the
        sheet and keep the line. It defaults to on in a framed viewer and off on
        a transparent background. The curtain disappears during flight.
      </p>
      <Heading page="configuration" index={2} />
      <p>
        <strong>SDK preview.</strong> Enable <code>flyThrough</code> on a course
        with a Race Line. Set <code>speedMps</code> in metres per second, enable{" "}
        <code>loop</code> to repeat the flight and choose{" "}
        <code>showControls</code> to display playback controls.
      </p>
      <a href={playground}>Try these settings in the Playground →</a>
    </section>
  );
}
function Snapshots() {
  return (
    <section>
      <Heading page="snapshots" index={0} />
      <p>
        Download the sample and serve it next to your HTML page. Pass the file
        URL as <code>source</code> to{" "}
        <a href="/docs/quick-start#mount">mountTrack()</a>. The browser must be
        able to read it without your TrackDraw credentials.
      </p>
      <Sample />
      <Heading page="snapshots" index={1} />
      <p>
        Save a new file under a unique URL and update the page that should use
        it. Leave existing files in place for historical results. To follow
        edits automatically, use a{" "}
        <a href="/docs/backend#publish">live project on the server</a>.
      </p>
    </section>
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
        <a href="/docs/events">SDK preview setup</a>.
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
          <pre>npm install @trackdraw/viewer@1.3.0</pre>
          <div className="lab-actions">
            <a className="lab-button hot" href="/docs/quick-start">
              Start
            </a>
            <a href={playground}>Try it in the Playground first</a>
          </div>
        </div>
      </div>
      <Heading page="overview" index={2} />
      <div className="lab-actions">
        {guides.frameworks.sections.map(([id, label]) => (
          <a key={id} className="lab-button" href={"/docs/frameworks#" + id}>
            {label}
          </a>
        ))}
      </div>
      <Heading page="overview" index={0} />
      <div className="docs-tasks">
        {[
          ["/docs/snapshots", "Load a track", "Serve a snapshot as JSON"],
          [
            "/docs/configuration#scene",
            "Choose the scene and camera",
            "Set the opening view",
          ],
          [
            "/docs/events#state",
            "Build your own controls",
            "Follow the state of the viewer",
          ],
          [
            "/docs/backend",
            "Connect your backend",
            "API keys, projects and publishing",
          ],
          [
            "/docs/backend#publish",
            "Publish a track",
            "Live projects and pinned snapshots",
          ],
          [
            "/docs/troubleshooting",
            "Fix a problem",
            "Start from what you see on the page",
          ],
        ].map(([href, title, hint]) => (
          <a className="task-link" href={href} key={href}>
            <strong>{title}</strong>
            <span>{hint}</span>
          </a>
        ))}
      </div>
      <Heading page="overview" index={1} />
      <div className="docs-lookup">
        {[
          ["/docs/configuration", "Configuration", "Viewer settings"],
          ["/docs/quick-start#mount", "Mounting", "mountTrack()"],
          ["/docs/events", "Events and state", "on() and getState()"],
          ["/docs/troubleshooting#versions", "Versions", "npm and SDK preview"],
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
  events: Events,
  backend: Backend,
  snapshots: Snapshots,
  troubleshooting: Troubleshooting,
};
export function Docs({ page }: { page: Guide }) {
  const [expanded, setExpanded] = useState(false);
  const { title, description, sections } = guides[page];
  const Article = articles[page];
  const long = page !== "overview" && sections.length >= 3;
  return (
    <Portal page="/docs">
      <main className={"portal-width guide" + (long ? " long" : "")}>
        <aside>
          <button
            aria-label={"Docs " + title}
            aria-controls="docs-menu"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            Docs <span>{title}</span>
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
          </nav>
        </aside>
        <article className={page === "overview" ? "overview" : "lab-docs"}>
          <h1>{page === "overview" ? "Docs" : title}</h1>
          <p>{description}</p>
          <Article />
        </article>
        {long && (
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
