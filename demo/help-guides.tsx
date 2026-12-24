import { Fragment, useEffect, useState, type ReactNode } from "react";
import { HeaderIcon } from "./header-icon";
import { ChevronRight } from "lucide-react";
import { guides } from "./guides";
import { github } from "./portal-shell";
import { ExampleCode } from "./example-panels";
import "./help-guides.css";

const symptoms = guides.troubleshooting.sections;
type Symptom = (typeof symptoms)[number][0];
const checks: Record<Symptom, [string, ReactNode][]> = {
  blank: [
    [
      "Does the container have a height?",
      <>
        Expect a positive width and height. If either is zero, set{" "}
        <code>height: 400px</code> on the mount element and reload.
      </>,
    ],
    [
      "Does the sample render?",
      <>
        Expect the Quick start track. If the console shows a missing export,
        install matching <a href="/docs/versions#install">package versions</a>{" "}
        and restart your dev server.
      </>,
    ],
  ],
  controls: [
    [
      "Is the viewer stylesheet loaded?",
      <>
        Expect styled buttons. Import{" "}
        <code>@trackdraw/viewer/static/trackdraw-viewer.css</code> once in your
        entry file.
      </>,
    ],
    [
      "Does the installed build support the control?",
      <>
        Expect <code>getState</code> in the preview only. If it is missing, use
        the <a href="/docs/versions#preview">preview build</a> or remove preview
        controls.
      </>,
    ],
  ],
  loading: [
    [
      "What did the request return?",
      "Expect a successful JSON response. If you see HTML or a 404, correct the public URL and check the network tab again.",
    ],
    [
      "Is it a supported track?",
      <>
        Expect a valid design or snapshot. Try a fresh export and check the{" "}
        <a href="/docs/loading-tracks">source format</a>.
      </>,
    ],
  ],
  "2d": [
    [
      "Which view is selected?",
      <>
        Expect <code>{'view: "3d"'}</code>. Set it when mounting the viewer.
      </>,
    ],
    [
      "Can the browser create a WebGL context?",
      "Expect a 3D scene in the Playground. If it also fails, enable hardware acceleration or try another browser.",
    ],
  ],
  flight: [
    [
      "Which build do you use?",
      <>Expect the preview build. If not: Flying is not on npm yet.</>,
    ],
    [
      "Is there a Race Line in the track?",
      <>
        Expect <code>flightAvailable: true</code>. If not: Draw one in Studio
        and export again.
      </>,
    ],
    [
      "Is flyThrough set?",
      <>
        Expect <code>{"flyThrough: {}"}</code>. If not: Add it. An empty object
        is enough.
      </>,
    ],
    [
      "Is the viewer in 3D?",
      <>
        Expect <code>{'view: "3d"'}</code>
        {". If not: Switch with "}
        <code>{'update({ view: "3d" })'}</code>.
      </>,
    ],
  ],
  fit: [
    [
      "Does the default camera work?",
      <>
        Expect the sample course in frame. Remove custom camera settings and
        compare with <a href="/docs/scenes#opening">the opening camera</a>.
      </>,
    ],
    [
      "Is the container narrow?",
      "Expect room for the entire course. Increase the camera distance and aim at the centre of the track.",
    ],
  ],
  artwork: [
    [
      "Are the images reachable?",
      "Expect image responses in the network tab. Replace expired URLs and check cross-origin access.",
    ],
    [
      "Are you offline?",
      <>
        Expect the artwork in the archive. If missing, include it when{" "}
        <a href="/docs/archives#make">creating the archive</a>.
      </>,
    ],
  ],
  react: [
    [
      "Does the effect clean up?",
      <>
        Expect one viewer per mount element. Call <code>destroy()</code> on
        cleanup, including when a pending mount finishes after unmount.
      </>,
    ],
    [
      "Are dependencies stable?",
      <>
        Expect a new mount only when needed. Use the{" "}
        <a href="/docs/frameworks">React example</a> and update the existing
        viewer.
      </>,
    ],
  ],
  scroll: [
    [
      "Does scrolling work beside the viewer?",
      "Expect normal page scrolling outside the canvas. If it fails there too, check the page for overflow locks.",
    ],
    [
      "Does the viewer fill the screen?",
      "Expect gestures on the track to move the camera. Leave a margin beside the viewer so visitors can scroll the page.",
    ],
  ],
};

export function Troubleshooting() {
  const [selected, setSelected] = useState<Symptom>("flight");
  useEffect(() => {
    function sync() {
      const hash = location.hash.slice(1);
      if (hash === "versions") {
        location.replace("/docs/versions" + location.search);
        return;
      }
      setSelected(symptoms.find(([id]) => id === hash)?.[0] ?? "flight");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (
      location.hash === "#" + selected &&
      window.matchMedia("(max-width: 1050px)").matches
    )
      document.getElementById(selected)?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  return (
    <>
      <div
        className="symptoms"
        style={{
          gridTemplateRows: "repeat(" + symptoms.length + ", 46px) auto",
        }}
      >
        {symptoms.map(([id, label, hint]) => (
          <Fragment key={id}>
            <a
              href={"#" + id}
              id={id}
              aria-current={selected === id ? "true" : undefined}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                if (location.hash !== "#" + id)
                  history.pushState(null, "", "#" + id);
                setSelected(id);
              }}
            >
              {label}
              <ChevronRight size={16} aria-hidden />
            </a>
            {selected === id && (
              <section aria-label={label} aria-live="polite">
                <h2>{label}</h2>
                <p>{hint}</p>
                <ol>
                  {checks[id].map(([question, answer], i) => (
                    <li key={question}>
                      <span aria-hidden>{i + 1}</span>
                      <div>
                        <strong>{question}</strong>
                        <div>{answer}</div>
                      </div>
                    </li>
                  ))}
                </ol>
                {id === "flight" && (
                  <ExampleCode
                    files={{ "": "console.log(viewer.getState());" }}
                  />
                )}
                <a
                  className="help-action primary"
                  href={
                    id === "flight"
                      ? "/playground?tab=controls"
                      : "/docs/quick-start"
                  }
                >
                  Compare with a working sample
                </a>
              </section>
            )}
          </Fragment>
        ))}
      </div>
      <section className="help-support">
        <h2>Still stuck?</h2>
        <p>
          Send the <a href="/docs/quick-start">smallest code</a> that shows it,
          your viewer version and your browser. Remove API keys, private
          addresses and unpublished tracks first.
        </p>
        <a className="help-action" href={github + "/issues/new"}>
          Open an issue on GitHub
        </a>
      </section>
    </>
  );
}

const features = [
  ["Show and replace a track", "mountTrack() setSource()", true],
  ["2D, 3D, scenes and transparent", "scene3D presentation", true],
  ["Read and validate files", "@trackdraw/schema", true],
  ["Fly the lap", "flyThrough", false],
  ["Your own controls", "getState() on() flight camera", false],
  ["TypeScript client for servers", "@trackdraw/viewer/server", false],
] as const;
const planned = [
  ["flight.seek(0.5)", "flight.seek(seconds)"],
  ['camera.setView("top")', "camera.top()"],
  ["camera.reset()", "camera.fit()"],
  ["flyThrough", "flight"],
  ["Ten events", "statechange, flightprogress, flightend and error"],
];
function Yes() {
  return (
    <span className="available">
      <HeaderIcon name="check" size={16} />
      Yes
    </span>
  );
}
export function Versions() {
  return (
    <>
      <div id="features" role="table" aria-label="What is where">
        <div role="row">
          {["", "Name in the SDK", "npm 1.3.0", "Preview build"].map(
            (label) => (
              <span
                key={label}
                role="columnheader"
                aria-label={label || "Feature"}
              >
                {label}
              </span>
            )
          )}
        </div>
        {features.map(([label, api, released]) => (
          <div role="row" key={label}>
            <span role="rowheader">{label}</span>
            <span role="cell">
              <code>{api}</code>
            </span>
            <span role="cell">{released ? <Yes /> : "No"}</span>
            <span role="cell">
              <Yes />
            </span>
          </div>
        ))}
      </div>
      <section>
        <h2 id="install">Install the release</h2>
        <p>
          <a href={github + "/releases"}>
            Use the same version of both packages.
          </a>
        </p>
        <ExampleCode
          files={{
            "": "npm install @trackdraw/viewer@1.3.0 @trackdraw/schema@1.3.0",
          }}
        />
      </section>
      <section>
        <h2 id="preview">Try the preview build</h2>
        <p>
          For testing only, because names will change. Build it from the main
          branch next to your project.
        </p>
        <ExampleCode
          files={{
            "": [
              "git clone " + github,
              "cd track-sdk && npm ci",
              "",
              "cd ../my-app",
              "npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer",
            ].join("\n"),
          }}
        />
      </section>
      <section>
        <h2 id="planned">Planned, not built yet</h2>
        <p>
          <a href={github + "/issues/83"}>
            Options from 1.3.0 keep working in every 1.x version. Preview names
            on the left are replaced.
          </a>
        </p>
        <div role="table" aria-label="Planned changes">
          <div role="row">
            <span role="columnheader">In the preview now</span>
            <span role="columnheader">Planned</span>
          </div>
          {planned.map(([before, after]) => (
            <div role="row" key={before}>
              <span role="cell">
                <code>{before}</code>
              </span>
              <span role="cell">
                {before === "Ten events" ? after : <code>{after}</code>}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
