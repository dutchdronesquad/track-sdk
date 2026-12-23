import { useEffect, useState } from "react";
import { Play, Pause } from "lucide-react";
import { github } from "./portal-shell";
import { Code, useViewer } from "./portal-viewer";
import { Comparison, Next } from "./viewer-guides";
import {
  buttonExample,
  controlTrack,
  controlsUrl,
  mountExample,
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

function Preview() {
  return (
    <p className="guide-note">
      <a href="/docs/events#events">SDK preview setup</a> · These controls
      require the development build.{" "}
      <a href={github + "/issues/83"}>Step 2 of #83</a> will change some names.
    </p>
  );
}
function Examples({ complete = false }: { complete?: boolean }) {
  const [react, select] = useState(false);
  return (
    <div className="control-code">
      <div role="group" aria-label="Example language">
        {["JavaScript", "React"].map((name) => (
          <button
            type="button"
            key={name}
            onClick={() => select(name === "React")}
            aria-pressed={react === (name === "React")}
          >
            {name}
          </button>
        ))}
      </div>
      <Code
        key={String(react)}
        value={
          react
            ? complete
              ? reactExample
              : reactSubscription
            : complete
              ? vanillaExample
              : buttonExample
        }
      />
    </div>
  );
}
function OpenControls() {
  return (
    <Next
      hint="Try the commands and watch the state change."
      href={controlsUrl}
      label="Open Controls"
    />
  );
}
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
  const action = playing ? "pause" : mode === "paused" ? "resume" : "play";
  const seconds = (state?.progress ?? 0) * (state?.durationSeconds ?? 0);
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
        <div className="control-host" ref={host} />
        <div className="control-bar" role="group" aria-label="Host controls">
          <button
            className="lab-button hot"
            disabled={!enabled}
            onClick={() => handle.current?.flight[action]()}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? "Pause" : mode === "paused" ? "Resume" : "Play"}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={state?.progress ?? 0}
            aria-label="Flight position"
            aria-valuetext={clock(seconds)}
            disabled={!enabled}
            onChange={(event) =>
              handle.current?.flight.seek(event.currentTarget.valueAsNumber)
            }
          />
          <span>{clock(seconds)}</span>
          <div className="lab-tabs">
            {(["3d", "2d"] as const).map((view) => (
              <button
                key={view}
                aria-pressed={state?.view === view}
                disabled={!state || (view === "3d" && !state.available3D)}
                onClick={() => handle.current?.update({ view })}
              >
                {view.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p role="status">{hint}</p>
    </>
  );
}
export function CustomControls() {
  return (
    <>
      <LiveControls />
      <p>
        These are ordinary HTML controls below the viewer. Scrub the timeline to
        pause, then resume from that point.{" "}
        <a href={controlsUrl}>Try the commands live</a>.
      </p>
      <Preview />
      <h2 id="hide">1. Hide the built-in buttons</h2>
      <p>
        Start with the{" "}
        <a href="/docs/quick-start#snapshot">Quick start page and snapshot</a>{" "}
        and install the preview packages. Turn off showViewControls and
        show3DAxes. Leave showCameraControls, showScenePicker and
        showResetControl off. Keep flyThrough enabled with showControls set to
        false. If you enable autoplay, always offer a pause button.
      </p>
      <Code value={mountExample} />
      <h2 id="commands">2. Send commands and follow the state</h2>
      <p>
        Save the sample as track.snapshot.json. Replace src/main.ts with the
        JavaScript example or mount the React component in your app. Both
        include the mount step and create the play button. Read cameraMode from
        the viewer so a finished lap or a built-in control can change the label.
      </p>
      <Examples complete />
      <p>
        For the rest of the toolbar, pass the slider’s fraction to{" "}
        <a href="/docs/methods#flight-seek">flight.seek()</a>. Multiply progress
        by durationSeconds for elapsed time. Switch views with{" "}
        <code>viewer.update({"{ view: '2d' }"})</code> or use 3d. Derive the
        pressed button from state.view.
      </p>
      <h2 id="missing">3. Plan for a missing flight</h2>
      <Comparison
        headers={["Situation", "State", "Host action"]}
        rows={[
          [
            "Checking WebGL or no WebGL 2",
            "available3D is false",
            "Show the plan. Disable 3D until available.",
          ],
          [
            "Visitor chose 2D",
            "view is 2d",
            "Keep the 3D switch available if supported.",
          ],
          [
            "Loading 3D",
            "cameraReady is false",
            "Wait before enabling camera or flight commands.",
          ],
          [
            "No playable path",
            "Camera ready but flightAvailable is false",
            "Disable playback. Check flyThrough and the Race Line ID or load a different track.",
          ],
        ]}
      />
      <h2 id="dispose">4. Clean up</h2>
      <p>
        In JavaScript call dispose() before removing or replacing the embed. In
        React, useSyncExternalStore unsubscribes on unmount. The effect aborts
        an unfinished load and destroys the mounted viewer. Keep one
        subscription per toolbar.
      </p>
      <OpenControls />
    </>
  );
}

export function Methods() {
  useEffect(() => {
    function reveal() {
      const target = document.getElementById(location.hash.slice(1));
      if (target instanceof HTMLDetailsElement) {
        target.open = true;
        target.scrollIntoView();
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <>
      <p className="guide-note">
        Unmarked methods ship in npm 1.3.0.{" "}
        <a href="/docs/events#events">Preview</a> methods work on both handles
        in the development build. Planned replacements from{" "}
        <a href={github + "/issues/83"}>#83</a> are not active yet.
      </p>
      <p>
        Camera and flight commands return true when accepted, not when animation
        finishes. They return false outside active 3D, before the camera is
        ready or after disposal. Flight also needs flyThrough and a playable
        Race Line.
      </p>
      {methods.map((group) => (
        <section className="method-group" key={group.id}>
          <h2 id={group.id}>{group.title}</h2>
          {group.items.map((item) => {
            const [name, summary, signature, description, change] = item;
            const preview =
              name.startsWith("camera.") ||
              name.startsWith("flight.") ||
              name === "on" ||
              name === "getState";
            return (
              <details key={name} id={methodId(name)}>
                <summary>
                  <code>{name}()</code>
                  <span>{summary}</span>
                  {preview && <b>Preview</b>}
                </summary>
                <code>{signature}</code>
                <p>{description}</p>
                {change && (
                  <p>
                    <b>Planned in #83</b> · {change}
                  </p>
                )}
              </details>
            );
          })}
        </section>
      ))}
      <p>
        See <a href="/docs/events#state">the state fields and event payloads</a>{" "}
        or <a href="/docs/custom-controls">build a toolbar</a>.
      </p>
      <OpenControls />
    </>
  );
}
export function Events() {
  return (
    <>
      <Preview />
      <h2 id="listen">Three events to start with</h2>
      <p>
        Every callback receives the full read-only ViewerState, including
        changes made by the built-in buttons. Read getState() once for the
        initial render. Subscribing does not replay the current state.
      </p>
      <Comparison
        headers={["Event", "When to use it"]}
        rows={Object.entries(mainEvents)}
      />
      <h2 id="temporary">Seven temporary events</h2>
      <p>
        New integrations should use statechange instead. These preview events
        also carry ViewerState and are scheduled for removal in #83.
      </p>
      <Comparison
        headers={["Event", "Current trigger"]}
        rows={Object.entries(temporaryEvents)}
      />
      <h2 id="state">getState()</h2>
      <p>
        The same frozen object is returned until something changes. A successful
        mount can precede camera readiness. Wait for 3D, cameraReady and
        flightAvailable before starting a lap.
      </p>
      <Comparison
        headers={["Field", "Values", "Meaning"]}
        rows={Object.entries(fields).map(([field, values]) => [
          field,
          ...values,
        ])}
      />
      <p>
        Today, seek takes a fraction. The planned API replaces progress with
        timeSeconds and accepts seconds for seek.
      </p>
      <h2 id="subscribe">Subscribe in JavaScript or React</h2>
      <p>
        Use the viewer from{" "}
        <a href="/docs/custom-controls#hide">the mount step</a>. Call the
        returned off function when the button goes away. In React import
        useCallback and useSyncExternalStore from React and pass the mounted
        handle as viewer.
      </p>
      <Examples />
      <h2 id="errors">Errors</h2>
      <p>
        Catch rejected mountTrack() and setSource() promises. There is no error
        event yet. If 3D fails, available3D becomes false and the viewer falls
        back to 2D. Keep the plan usable and disable camera commands.
      </p>
      <h2 id="events">SDK preview setup</h2>
      <p>
        Clone <a href={github}>track-sdk</a> alongside your app. Run{" "}
        <code>npm ci</code> on main in the SDK repository to build both
        packages. In your app, install the local packages.
      </p>
      <Code value="npm install ../track-sdk/packages/schema ../track-sdk/packages/viewer" />
      <OpenControls />
    </>
  );
}
