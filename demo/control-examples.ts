import { quickStart, playgroundPath, snippets } from "./portal-model";
const buttonCode = `const button = document.createElement("button");
button.type = "button";
document.querySelector("#track").after(button);
function sync(state) {
  button.disabled = !state.cameraReady || !state.flightAvailable;
  button.textContent = state.cameraMode === "flight" ? "Pause"
    : state.cameraMode === "paused" ? "Resume" : "Play";
}
button.onclick = () => {
  const mode = viewer.getState().cameraMode;
  if (mode === "flight") viewer.flight.pause();
  else if (mode === "paused") viewer.flight.resume();
  else viewer.flight.play();
};
sync(viewer.getState());
const off = viewer.on("statechange", sync);`;
export const buttonExample = `// Add after mountTrack in the JavaScript example.
${buttonCode}
// Before destroying the viewer, call off() and button.remove().`;

export const controlOptions = {
  initialView: "3d",
  scene3D: "daylight",
  showViewControls: false,
  show3DAxes: false,
  flyThrough: { showControls: false },
} as const;
export const controlTrack = {
  source: quickStart.preview.source,
  ...controlOptions,
};
export const controlsUrl =
  playgroundPath(quickStart.track.id, controlOptions) + "&tab=controls";
export const mountExample = snippets(controlOptions, true).JavaScript;
export const vanillaExample =
  mountExample +
  "\n\n" +
  buttonCode +
  `

// Call when removing this embed.
function dispose() {
  off();
  button.remove();
  viewer.destroy();
}`;
export const reactSubscription = `function FlightButton({ viewer }) {
  const state = useSyncExternalStore(
    useCallback(notify => viewer.on("statechange", notify), [viewer]),
    () => viewer.getState()
  );
  const mode = state.cameraMode;
  function toggle() {
    if (mode === "flight") viewer.flight.pause();
    else if (mode === "paused") viewer.flight.resume();
    else viewer.flight.play();
  }
  return (
    <button type="button" onClick={toggle}
      disabled={!state.cameraReady || !state.flightAvailable}>
      {mode === "flight" ? "Pause" : mode === "paused" ? "Resume" : "Play"}
    </button>
  );
}`;
export const reactExample = `import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

${reactSubscription}

export default function Track() {
  const host = useRef(null);
  const [viewer, setViewer] = useState(null);
  useEffect(() => {
    const abort = new AbortController();
    const pending = mountTrack(host.current, {
      signal: abort.signal,
      source: "./track.snapshot.json",
      ...${JSON.stringify(controlOptions, null, 2).replaceAll("\n", "\n      ")}
    }).then(track => {
      if (!abort.signal.aborted) setViewer(track);
      return track;
    }).catch(error => {
      if (!abort.signal.aborted) console.error(error);
    });
    return () => {
      abort.abort();
      pending.then(track => track?.destroy());
    };
  }, []);
  return <>
    <div ref={host} style={{ height: 480 }} />
    {viewer && <FlightButton viewer={viewer} />}
  </>;
}`;

export const commands = `play.onclick = () =>
  viewer.getState().cameraMode === "flight"
    ? viewer.flight.pause()
    : viewer.flight.play(); // also resumes

function render(state) {
  play.disabled = !state.cameraReady || !state.flightAvailable;
  play.textContent = state.cameraMode === "flight" ? "Pause" : "Play";
}

render(viewer.getState());
viewer.on("statechange", render);`;
