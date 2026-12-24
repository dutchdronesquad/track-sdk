import { useEffect, useRef, useState } from "react";
import { hostOnly, previewOnly, settings, settingId } from "./viewer-settings";
import { playgroundPath } from "./portal-model";
import { useViewer, CopyButton } from "./portal-viewer";
import { guides } from "./guides";
import { Snippet } from "./guide-code";
import { projects } from "./race-event/model";
import grid from "./assets/portal/grid-light.webp";
import alkmaar from "./assets/portal/alk-light.webp";
import poster from "./assets/portal/ex-overlay.webp";
import "./viewer-guides.css";

const sport = {
  initialView: "3d",
  scene3D: "alkmaar",
  showRaceLineCurtain: false,
} as const;
export function Next({
  hint,
  href,
  label,
}: {
  hint: string;
  href: string;
  label: string;
}) {
  return (
    <div className="guide-next">
      <span>{hint}</span>
      <a className="lab-button hot" href={href}>
        {label}
      </a>
    </div>
  );
}
export function Comparison({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <table className="guide-table">
      <thead>
        <tr>
          {headers.map((h) => (
            <th scope="col" key={h}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...cells]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {cells.map((cell, i) => (
              <td key={headers[i + 1]}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
const featured = new Map([
  [
    "scene3D",
    "Surroundings in 3D. Auto uses the venue saved with the track, or the grid.",
  ],
  [
    "showRaceLineCurtain",
    "The sheet between the line and the floor. Hidden during a flight, and off by default on a transparent background.",
  ],
  ["showObstacleNumbers", "Numbers in flying order on the 2D plan."],
  [
    "flyThrough",
    "Lets visitors fly the lap. An empty object uses the defaults.",
  ],
  ["flyThrough.speedMps", "Speed in metres per second."],
]);
function SettingsList({ expanded }: { expanded: boolean }) {
  return (
    <div className="settings-list" id="settings-list">
      {settings.map((group) => {
        const visible =
          expanded || group.items.some(([name]) => featured.has(name));
        return (
          <section key={group.id} hidden={!visible}>
            <h2 id={group.id}>
              {group.id === "race-line" ? "Race Line" : group.title}
            </h2>
            {group.items.map(([name, type, value, help]) => (
              <div
                key={name}
                id={settingId(name)}
                className="guide-setting"
                hidden={!expanded && !featured.has(name)}
              >
                <div>
                  <a href={"#" + settingId(name)}>
                    <code>{name}</code>
                  </a>
                  {previewOnly(name) && <strong>Preview</strong>}
                  {hostOnly.has(name) && <small>Host only</small>}
                  <span>
                    {value === "required" ? (
                      "Required"
                    ) : (
                      <>
                        Default <code>{value}</code>
                      </>
                    )}
                  </span>
                </div>
                <code>
                  {!expanded && name === "flyThrough.speedMps"
                    ? "number, 1 to 40"
                    : type}
                </code>
                <p>{expanded ? help : (featured.get(name) ?? help)}</p>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
function SettingsExample() {
  return (
    <div className="settings-example" id="hide-curtain">
      <Snippet
        heading="Try it"
        code={`scene3D: "${sport.scene3D}",
showRaceLineCurtain: ${sport.showRaceLineCurtain},`}
      />
      <figure>
        <a href={playgroundPath("harbour", { ...sport, scene3D: "grid" })}>
          <img className="grid" src={grid} alt="Harbour Loop on the grid" />
        </a>
        <figcaption>
          <strong>Grid.</strong> True positions, no venue.
        </figcaption>
      </figure>
      <figure>
        <a href={playgroundPath("harbour", sport)}>
          <img
            className="alkmaar"
            src={alkmaar}
            alt="Harbour Loop in Sportpaleis Alkmaar"
          />
        </a>
        <figcaption>
          <strong>Sportpaleis Alkmaar.</strong> Centred on the infield, same
          size.
        </figcaption>
      </figure>
      <p>
        Does a track look misplaced? Compare both. If it is also off in Grid,
        the cause is in the track.
      </p>
      <a className="settings-open" href={playgroundPath("harbour", sport)}>
        Open this in the Playground
      </a>
    </div>
  );
}
export function Configuration() {
  const [expanded, setExpanded] = useState(false);
  const pendingTarget = useRef<HTMLElement | null>(null);
  useEffect(() => {
    function sync() {
      const target = document.getElementById(location.hash.slice(1));
      if (target?.closest("[hidden]")) {
        pendingTarget.current = target;
        setExpanded(true);
      } else if (!location.hash) setExpanded(false);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (expanded) {
      pendingTarget.current?.scrollIntoView();
      pendingTarget.current = null;
    }
  }, [expanded]);
  return (
    <>
      <p>
        <button
          className="settings-toggle"
          type="button"
          aria-expanded={expanded}
          aria-controls="settings-list"
          title="Toggle all SDK settings"
          onClick={() => setExpanded(!expanded)}
        >
          Every setting
        </button>{" "}
        with its default. A setting without a label is on npm. Settings marked{" "}
        <a href="/docs/versions#preview">Preview</a> need the preview build.
      </p>
      {expanded && (
        <nav className="settings-jump" aria-label="Configuration sections">
          {guides.configuration.sections.map(([id, title]) => (
            <a href={"#" + id} key={id}>
              {title}
            </a>
          ))}
        </nav>
      )}
      <div className="settings-layout">
        <SettingsList expanded={expanded} />
        <SettingsExample />
      </div>
      <h2 id="defaults">Where a value comes from</h2>
      <Comparison
        headers={["Value comes from", "Used when"]}
        rows={[
          ["Your options", "You pass the setting to mountTrack()"],
          ["The track", 'scene3D is "auto" and a venue is saved with it'],
          ["SDK default", "Nothing else sets it"],
          [
            "Playground start",
            "Only in the Playground. The copied code always spells it out",
          ],
        ]}
      />
      <section hidden={!expanded}>
        <h2 id="json">
          Presentation JSON <small>Preview</small>
        </h2>
        <p>
          Save settings without a Host only label in the <code>options</code> of
          a version 1 presentation, including preview settings on the preview
          build. The record’s separate <code>source</code> identifies a project
          by projectId or a pinned snapshot by snapshotId. Resolve that
          reference before mounting.
        </p>
        <p>
          Keep the mount URL, file or object, callbacks, abort signal,
          controlled view, labels, asset URL, gate colours and test flags on the
          host. Never put API keys in the page.
        </p>
        <Next
          hint="See how the venue affects the view."
          label="Scenes and camera"
          href="/docs/scenes"
        />
      </section>
    </>
  );
}

const overlay = {
  source: projects[1].snapshot,
  presentation: "transparent",
  showResetControl: false,
} as const;
const overlayCode = `const viewer = await mountTrack("#track", {
  source: "/breakwater.snapshot.json",
  presentation: "transparent",
  showResetControl: false,
});

// Your own way back after a visitor turned the course
resetButton.onclick = () => viewer.resetOverview();`;
function InteractiveOverlay() {
  const { host, error, handle } = useViewer(overlay);
  return (
    <>
      <div className="overlay-host" ref={host} />
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <button
          type="button"
          className="overlay-reset"
          onClick={() => handle.current?.resetOverview()}
        >
          Reset view
        </button>
      )}
    </>
  );
}
export function Transparent() {
  const [background, choose] = useState("Sunset");
  const [active, setActive] = useState(false);
  return (
    <>
      <div className="overlay-demo" id="try">
        <div className={"overlay-track " + background}>
          {active ? (
            <InteractiveOverlay />
          ) : (
            <button
              type="button"
              className="overlay-start"
              aria-label="Explore Breakwater in 3D"
              onClick={() => setActive(true)}
            >
              <img
                src={poster}
                alt="Breakwater, drawn on a page with its own background"
              />
            </button>
          )}
        </div>
        <div className="background-options">
          <span>Page background</span>
          <div role="group" aria-label="Page background">
            {["White", "Night", "Sunset"].map((label) => (
              <button
                type="button"
                key={label}
                aria-pressed={background === label}
                onClick={() => choose(label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="overlay-code">
        <Snippet code={overlayCode} focus={/presentation:|showResetControl:/} />
        <CopyButton text={overlayCode} />
      </div>
      <section>
        <h2 id="changes">What changes</h2>
        <Comparison
          headers={["", "Framed", "Transparent"]}
          rows={[
            ["Background", "A scene", "Your page"],
            [
              "Opening view",
              "2D or 3D, as you set it",
              "3D, whole course in view",
            ],
            [
              "Toolbar and height curtain",
              "On",
              "Off, unless you turn them on",
            ],
            ["3D axes", "Off by default", "Off by default"],
            ["camera3D", "Used", "Ignored"],
            ["Fly-through", "Yes, in the preview build", "No"],
            ["Without WebGL2", "2D plan", "2D plan with its own background"],
          ]}
        />
      </section>
      <section>
        <h2 id="stream">In a livestream</h2>
        <p>
          Add the page as a browser source in OBS. Make html and body
          transparent and give the element a fixed size.
        </p>
      </section>
      <div className="track-action">
        The complete page for a stream, ready to copy.
        <a href="/develop?recipe=livestream">Open the livestream overlay</a>
      </div>
    </>
  );
}
