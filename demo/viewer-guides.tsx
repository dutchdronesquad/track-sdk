import { useState } from "react";
import { hostOnly, previewOnly, settings, settingId } from "./viewer-settings";
import { quickStart, playgroundPath, snippets } from "./portal-model";
import { Code, useViewer } from "./portal-viewer";
import { guides } from "./guides";
import "./viewer-guides.css";

const sport = {
  initialView: "3d",
  scene3D: "alkmaar",
  showRaceLineCurtain: false,
} as const;
const sportLink = playgroundPath(quickStart.track.id, sport);
const gridLink = playgroundPath(quickStart.track.id, {
  ...sport,
  scene3D: "grid",
});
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
const scenes = {
  grid: "Grid for checking positions",
  daylight: "Outdoor field",
  hall: "Sports hall",
  alkmaar: "Sportpaleis Alkmaar",
};
function Scene({ name }: { name: keyof typeof scenes }) {
  return (
    <figure>
      <div className={"guide-image " + name} />
      <figcaption>
        <code>{JSON.stringify(name)}</code> {scenes[name]}
      </figcaption>
    </figure>
  );
}
export function Configuration() {
  return (
    <>
      <p>
        <a href="/docs/events#events">Set up the SDK preview</a> for the marked
        options. <a href="#json">Host only</a> means the option stays out of
        saved presentation JSON.
      </p>
      <nav className="settings-jump" aria-label="Configuration sections">
        {guides.configuration.sections.map(([id, title]) => (
          <a href={"#" + id} key={id}>
            {title}
          </a>
        ))}
      </nav>
      <div className="settings-layout">
        <div className="settings-list">
          {settings.map((group) => (
            <section key={group.id}>
              <h2 id={group.id}>{group.title}</h2>
              {group.items.map(([name, type, value, help]) => (
                <div key={name} id={settingId(name)} className="guide-setting">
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
                  <code>{type}</code>
                  <p>{help}</p>
                </div>
              ))}
            </section>
          ))}
        </div>
        <div className="settings-example" id="hide-curtain">
          <h2>Try it</h2>
          <p>
            Use the <a href="/docs/quick-start#snapshot">Quick start files</a>.
            Save the sample as track.snapshot.json and replace src/main.ts to
            open Sportpaleis with the curtain hidden.
          </p>
          <Code value={snippets(sport, true).JavaScript} />
          <div className="scene-pair">
            <Scene name="grid" />
            <Scene name="alkmaar" />
          </div>
          <p>
            Check the same course in <a href={gridLink}>Grid</a>. If gates are
            out of line there too, check the track coordinates. If only the
            venue looks wrong, check the field dimensions.
          </p>
          <a className="lab-button" href={sportLink}>
            Open this in the Playground
          </a>
        </div>
      </div>
      <h2 id="defaults">Where a value comes from</h2>
      <Comparison
        headers={["Value", "When it applies"]}
        rows={[
          [
            "Your options",
            "Explicit values override defaults, including false. A specific scene overrides the saved venue.",
          ],
          [
            "The track",
            "With scene3D set to auto or omitted, the saved venue wins. Without one you get Grid.",
          ],
          [
            "SDK default",
            "Omit an option to use the default for that presentation. The list above starts with framed mode.",
          ],
          [
            "Playground start",
            "A fresh Playground opens the flight circuit in 3D at Sportpaleis, with camera buttons on, axes off and looping flight at 7 m/s. A shared link restores its own options.",
          ],
        ]}
      />
      <h2 id="json">
        Presentation JSON <small>Preview</small>
      </h2>
      <p>
        Save settings without a Host only label in the <code>options</code> of a
        version 1 presentation, including preview settings on the preview build.
        The record’s separate <code>source</code> identifies a project by
        projectId or a pinned snapshot by snapshotId. Resolve that reference
        before mounting.
      </p>
      <p>
        Keep the mount URL, file or object, callbacks, abort signal, controlled
        view, labels, asset URL, gate colours and test flags on the host. Never
        put API keys in the page.
      </p>
      <Next
        hint="See how the venue affects the view."
        label="Scenes and camera"
        href="/docs/scenes"
      />
    </>
  );
}

const transparent = {
  presentation: "transparent",
  showResetControl: false,
} as const;
const overlay = { source: quickStart.preview.source, ...transparent };
export function Transparent() {
  const [background, choose] = useState("Sunset");
  const { host, error } = useViewer(overlay);
  return (
    <>
      <div className="overlay-demo" id="try">
        <div className={"overlay-track " + background} ref={host} />
        {error && <p role="alert">{error}</p>}
        <div className="lab-actions" role="group" aria-label="Page background">
          <span>Page background</span>
          {["White", "Night", "Sunset"].map((label) => (
            <button
              key={label}
              aria-pressed={background === label}
              onClick={() => choose(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p>
        Save the sample as track.snapshot.json and replace src/main.ts in the{" "}
        <a href="/docs/quick-start">Quick start</a>. To give visitors your own
        reset button, call <code>viewer.resetOverview()</code> when they press
        it.
      </p>
      <Code value={snippets(transparent, true).JavaScript} />
      <h2 id="changes">What changes</h2>
      <Comparison
        headers={["Setting", "Framed", "Transparent"]}
        rows={[
          ["Background", "Scene", "Your page around the bounded floor"],
          ["Opening view", "2D by default", "3D fitted to the course"],
          ["View switch, axes and curtain", "On", "Off unless enabled"],
          ["Reset control", "Off", "On unless disabled"],
          ["camera3D", "Custom opening view", "Automatic fit takes priority"],
          ["Scene picker and camera buttons", "Optional", "Unavailable"],
          ["Flight", "SDK preview", "Unavailable"],
          ["Without WebGL 2", "2D plan", "2D plan with its own background"],
        ]}
      />
      <h2 id="stream">In a livestream</h2>
      <p>
        Add your page as a browser source in OBS. Give the viewer a fixed
        height, match the source dimensions to the overlay and leave the page
        background transparent. The overlay uses the same npm package as Quick
        start.
      </p>
      <Next
        hint="Copy the overlay and sample track."
        href="/develop?recipe=livestream"
        label="Open the livestream overlay"
      />
    </>
  );
}
