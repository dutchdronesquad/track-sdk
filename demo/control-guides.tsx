import { useEffect, useState } from "react";
import { Snippet } from "./guide-code";
import { HeaderIcon } from "./header-icon";
import { useDarkTheme } from "./use-dark-theme";
import light from "./assets/portal/fly-light.webp";
import dark from "./assets/portal/fly-dark.webp";
import { Pause } from "lucide-react";
import { github } from "./portal-shell";
import { useViewer } from "./portal-viewer";
import { ReferenceTable } from "./reference-table";
import {
  controlTrack,
  controlsUrl,
  vanillaExample,
  reactExample,
  reactSubscription,
} from "./control-examples";
import {
  methods,
  methodId,
  mainEvents,
  temporaryEvents,
  fields,
} from "./control-reference";
import "./control-guides.css";

function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}
function LiveControls() {
  const { host, handle, state, error } = useViewer(controlTrack);
  const ready = state?.view === "3d" && state.cameraReady;
  const enabled = ready && state.flightAvailable;
  const mode = state?.cameraMode;
  const playing = mode === "flight";
  const isDark = useDarkTheme();
  const [started, start] = useState(false);
  const poster =
    !started &&
    !error &&
    (!state || (state.available3D && (!ready || enabled)));
  const progress = poster ? 0.18 : (state?.progress ?? 0);
  const seconds = poster ? 3 : progress * (state?.durationSeconds ?? 0);
  function toggle() {
    const flight = handle.current?.flight;
    if (poster) flight?.seek(progress);
    start(true);
    if (playing) flight?.pause();
    else flight?.play();
  }
  const hint =
    error ||
    (!state
      ? "Loading the viewer…"
      : !state.available3D
        ? "Showing the plan while 3D is unavailable."
        : state.view === "2d"
          ? "Switch to 3D to fly."
          : !ready
            ? "Preparing the camera…"
            : !enabled
              ? "This track has no playable Race Line."
              : "");
  return (
    <>
      <div className="control-demo" id="live">
        <div className="control-stage" onPointerDown={() => start(true)}>
          <div ref={host} inert={poster} />
          {poster && (
            <img
              src={isDark ? dark : light}
              alt="Paused flight with buttons outside the viewer"
            />
          )}
        </div>
        <div className="control-bar" role="group" aria-label="Host controls">
          <button
            className="control-primary"
            disabled={!enabled}
            onClick={toggle}
          >
            {playing ? (
              <Pause size={14} />
            ) : (
              <HeaderIcon name="play" size={14} />
            )}
            {playing ? "Pause" : mode === "paused" ? "Resume" : "Play"}
          </button>
          <div className="control-timeline">
            <div>
              <div style={{ width: progress * 100 + "%" }} />
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={progress}
              aria-label="Flight position"
              aria-valuetext={clock(seconds)}
              disabled={!enabled}
              onChange={(event) => {
                start(true);
                handle.current?.flight.seek(event.currentTarget.valueAsNumber);
              }}
            />
          </div>
          <span>{clock(seconds)}</span>
          <div className="control-views">
            {(["3d", "2d"] as const).map((view) => (
              <button
                key={view}
                aria-pressed={(state?.view ?? "3d") === view}
                disabled={!state || (view === "3d" && !state.available3D)}
                onClick={() => {
                  start(true);
                  handle.current?.update({ view });
                }}
              >
                {view.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p role="status">
        {hint && !poster
          ? hint
          : "These are ordinary HTML buttons below the viewer."}
      </p>
    </>
  );
}

const commands = `play.onclick = () =>
  viewer.getState().cameraMode === "flight"
    ? viewer.flight.pause()
    : viewer.flight.play(); // also resumes

function render(state) {
  play.disabled = !state.cameraReady || !state.flightAvailable;
  play.textContent = state.cameraMode === "flight" ? "Pause" : "Play";
}

render(viewer.getState());
viewer.on("statechange", render);`;
const situations = [
  ["Situation", "State", "Your button"],
  ["3D is loading", "cameraReady: false", "Disabled"],
  ["No Race Line in the track", "flightAvailable: false", "Hide it"],
  ["No WebGL", "available3D: false", "Show the plan, hide 3D"],
  ["Visitor chose 2D", 'view: "2d"', "Disabled until 3D is back"],
];
export function CustomControls() {
  const [language, select] = useState("JavaScript");
  const react = language === "React";
  return (
    <>
      <div className="control-links">
        <a className="control-primary" href={controlsUrl}>
          Try the commands live
        </a>
        <a href="/docs/versions#preview">Needs the preview build</a>
      </div>
      <LiveControls />
      <section>
        <h2 id="hide">1. Hide the built-in buttons</h2>
        <p>Keep flyThrough, otherwise there is no flight to control.</p>
        <Snippet
          focus={/showViewControls|flyThrough/}
          code={`const viewer = await mountTrack("#track", {
  source: "/harbour.snapshot.json",
  initialView: "3d",
  showViewControls: false,
  flyThrough: { showControls: false },
});`}
        />
      </section>
      <section>
        <h2 id="commands">2. Send commands and follow the state</h2>
        <p>
          Do not keep your own “is playing” variable. A lap can end or 3D can
          stop without your button.
        </p>
        <Snippet
          key={language}
          heading={["JavaScript", "React"].map((name) => (
            <button
              key={name}
              aria-pressed={name === language}
              onClick={() => select(name)}
            >
              {name}
            </button>
          ))}
          code={react ? reactExample : vanillaExample}
          display={react ? reactExample : commands}
        />
      </section>
      <section>
        <h2 id="missing">3. Plan for a missing flight</h2>
        <p>The state tells you why a button cannot work.</p>
        <div role="table" aria-labelledby="missing">
          {situations.map((row, i) => (
            <div role="row" key={row[0]}>
              {row.map((cell, j) => (
                <span key={cell} role={i ? "cell" : "columnheader"}>
                  {i && j === 1 ? <code>{cell}</code> : cell}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 id="dispose">4. Clean up</h2>
        <Snippet
          code={`off();            // the function that viewer.on() returned
viewer.destroy(); // frees the 3D scene`}
        />
      </section>
    </>
  );
}

function SeekDetails() {
  return (
    <>
      <dl>
        <dt>progress</dt>
        <dd>0 at the start, 1 at the end of the lap</dd>
        <dt>Returns</dt>
        <dd>false outside 0 to 1, or when there is no flight</dd>
        <dt>Needs</dt>
        <dd>
          3D view and <code>flightAvailable</code>
        </dd>
        <dt>Fires</dt>
        <dd>
          <code>flightprogress</code> and <code>statechange</code>
        </dd>
        <dt>Will change</dt>
        <dd>Takes seconds instead of a fraction</dd>
      </dl>
      <Snippet
        code={`// Halfway round the lap
viewer.flight.seek(0.5);`}
      />
    </>
  );
}
const directViewer = methods[0].items.find(
  ([name]) => name === "createTrackDrawViewer"
)!;
export function Methods() {
  useEffect(() => {
    function reveal() {
      const target = document.getElementById(location.hash.slice(1));
      const details = target?.closest("details");
      if (details) {
        details.open = true;
        target?.scrollIntoView();
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <>
      <div className="method-note">
        Methods without a label are on npm. <b>Preview</b> methods need the
        preview build, and some names will still change.{" "}
        <a href="/docs/versions#planned">See what changes</a>
      </div>
      {methods.map((group) => (
        <section className="method-group" key={group.id}>
          <h2 id={group.id}>{group.title}</h2>
          {group.items.map(
            ([name, summary, signature, description, change]) => {
              if (name === directViewer[0]) return null;
              const preview =
                name.startsWith("camera.") ||
                name.startsWith("flight.") ||
                name === "on" ||
                name === "getState";
              const seek = name === "flight.seek";
              return (
                <details key={name} id={methodId(name)} open={seek}>
                  <summary>
                    <code>{name}()</code>
                    <span>{summary}</span>
                    <b>{preview && "Preview"}</b>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </summary>
                  <div className="method-body">
                    <code>{signature}</code>
                    {seek ? (
                      <SeekDetails />
                    ) : (
                      <>
                        <p>{description}</p>
                        {change && (
                          <p>
                            <b>Planned in #83</b> · {change}
                          </p>
                        )}
                        {name === "mountTrack" && (
                          <>
                            <code id={methodId(directViewer[0])}>
                              {directViewer[2]}
                            </code>
                            <p>{directViewer[3]}</p>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </details>
              );
            }
          )}
        </section>
      ))}
      <div className="track-action">
        Run every command on a real track and read what comes back.
        <a href={controlsUrl}>Open Controls</a>
      </div>
    </>
  );
}
const subscription = `const off = viewer.on("statechange", (state) => {
  playButton.disabled = !state.flightAvailable;
  playButton.textContent =
    state.cameraMode === "flight" ? "Pause" : "Play";
});

off(); // when this toolbar is removed`;

export function Events() {
  const [language, select] = useState("JavaScript");
  useEffect(() => {
    function reveal() {
      if (location.hash === "#events") {
        const preview = document.getElementById("events");
        if (preview instanceof HTMLDetailsElement) preview.open = true;
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <>
      <details id="events">
        <summary>Needs the preview build</summary>
        <p>
          Clone <a href={github}>track-sdk</a> alongside your app. Run{" "}
          <code>npm ci</code> on main in the SDK repository to build both
          packages. In your app, install the local packages.
        </p>
        <Snippet code="npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer" />
      </details>
      <div id="subscribe">
        <Snippet
          key={language}
          heading={["JavaScript", "React"].map((name) => (
            <button
              key={name}
              aria-pressed={name === language}
              onClick={() => select(name)}
            >
              {name}
            </button>
          ))}
          code={language === "React" ? reactSubscription : subscription}
        />
      </div>
      <section>
        <h2 id="listen">Three events are enough</h2>
        <p>Every listener receives the complete state.</p>
        <ReferenceTable
          id="events-table"
          headers={["Use this", "For", "It fires when"]}
          rows={Object.entries(mainEvents).map(([name, [use, when]]) => [
            <code key={name}>{name}</code>,
            <strong key={use}>{use}</strong>,
            when,
          ])}
        />
      </section>
      <section>
        <h2 id="temporary">Seven more, for now</h2>
        <p>
          The preview build also has these. They are planned to go, because the
          state already says the same.
        </p>
        <div className="temporary-events">
          {Object.entries(temporaryEvents).map(([name, hint]) => (
            <code key={name} title={hint}>
              {name}
            </code>
          ))}
        </div>
      </section>
      <section>
        <h2 id="state">The state</h2>
        <p>
          What getState() returns, and what each event carries. It is read-only.
        </p>
        <ReferenceTable
          id="state-table"
          headers={["Field", "Values", "Meaning"]}
          rows={Object.entries(fields).map(([name, [values, meaning]]) => [
            <code key={name}>{name}</code>,
            <code key={values}>{values}</code>,
            meaning,
          ])}
        />
      </section>
      <section>
        <h2 id="react">In React</h2>
        <p>
          getState() returns the same object until something changes, so React
          can read it directly.
        </p>
        <Snippet
          code={`function useViewerState(viewer: MountedTrack) {
  return useSyncExternalStore(
    (changed) => viewer.on("statechange", changed),
    () => viewer.getState()
  );
}`}
        />
      </section>
      <section>
        <h2 id="errors">Errors</h2>
        <p>
          There is no error event yet. A failed load rejects mountTrack() or
          setSource(). When 3D stops working, available3D becomes false.
        </p>
      </section>
      <div className="track-action">
        Watch events and state while you press the buttons.
        <a href={controlsUrl}>Open Controls</a>
      </div>
    </>
  );
}
