import { useEffect, useState } from "react";
import { hostOnly, previewOnly, settings, settingId } from "./viewer-settings";
import {
  quickStart,
  playgroundPath,
  snippets,
  wideCamera,
  narrowCamera,
} from "./portal-model";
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
            Replace main.js to open Sportpaleis with the curtain hidden.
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

const mountBody = `const abort = new AbortController();
  const pending = mountTrack(host, {
    source: "./track.snapshot.json",
    initialView: "3d",
    signal: abort.signal
  }).catch(error => {
    if (!abort.signal.aborted) console.error(error);
  });
  return () => {
    abort.abort();
    pending.then(viewer => viewer?.destroy());
  };`;
const imports =
  'import { mountTrack } from "@trackdraw/viewer";\nimport "@trackdraw/viewer/static/trackdraw-viewer.css";';
const examples: Record<string, string> = {
  react: quickStart.starter.React,
  vue: `<script setup>
import { ref, onMounted, onUnmounted } from "vue";
${imports}
const element = ref(null);
let cleanup;
function start(host) {
  ${mountBody}
}
onMounted(() => { cleanup = start(element.value); });
onUnmounted(() => cleanup?.());
</script>

<template>
  <div ref="element" style="height: 480px"></div>
</template>`,
  svelte: `<script>
import { onMount } from "svelte";
${imports}
let host;
onMount(() => {
  ${mountBody}
});
</script>

<div bind:this={host} style="height: 480px"></div>`,
  javascript: quickStart.starter.JavaScript,
};
export function Frameworks() {
  const [selected, setSelected] = useState("react");
  useEffect(() => {
    function sync() {
      const id = location.hash.slice(1);
      if (Object.hasOwn(examples, id)) setSelected(id);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <>
      <p>
        Install <code>@trackdraw/viewer@1.3.0</code> and serve the{" "}
        <a href="/docs/quick-start#snapshot">sample snapshot</a> alongside the
        page. Use a component in React, Vue 3 or Svelte 5. For JavaScript, start
        with the Quick start HTML.
      </p>
      <div className="framework-code">
        <div className="framework-links">
          {guides.frameworks.sections
            .filter(([id]) => Object.hasOwn(examples, id))
            .map(([id, title]) => (
              <a
                id={id}
                href={"#" + id}
                key={id}
                aria-current={selected === id ? "true" : undefined}
              >
                {title}
              </a>
            ))}
        </div>
        <Code key={selected} value={examples[selected]} />
      </div>
      <h2 id="server">Server rendering</h2>
      <p>
        Render a container with a height on the server. Mount only in the
        browser, inside the effect or mount hook. To defer the bundle, load the
        viewer with a dynamic import inside that hook. Abort pending loads on
        unmount and destroy a completed viewer.
      </p>
      <h2 id="html">HTML without a build</h2>
      <p>
        Copy trackdraw-viewer.css and trackdraw-viewer.global.js from{" "}
        <code>node_modules/@trackdraw/viewer/dist/static</code> next to the HTML
        and snapshot. Serve the folder over HTTP.
      </p>
      <Code value={quickStart.starter.HTML} />
      <h2 id="browsers">Browsers</h2>
      <p>
        3D requires WebGL 2. When it is unavailable the viewer shows a 2D plan.
        Use <code>onViewStateChange</code> to check the effective view before
        enabling 3D controls.
      </p>
      <Next
        hint="Choose where your track comes from."
        href="/docs/loading-tracks"
        label="Loading tracks"
      />
    </>
  );
}

export function LoadingTracks() {
  return (
    <>
      <h2 id="sources">Sources</h2>
      <Comparison
        headers={["Pass as source", "When to use it"]}
        rows={[
          [
            "JSON URL",
            "A string or URL for a public snapshot. The browser needs read access.",
          ],
          [
            "Archive URL",
            "A .tdviewer.zip with its textures. Serve with a .zip suffix or ZIP content type for the larger download limit.",
          ],
          [
            "ViewerDesignSnapshot",
            "An object already loaded by your application. Pass the whole snapshot including metadata.",
          ],
          [
            "File or Blob",
            "A local JSON or ZIP selected by a visitor. Reading the file does not upload it.",
          ],
        ]}
      />
      <p className="guide-note">
        JSON files and downloads can be up to 4,000,000 bytes. Archives can be
        up to 64,000,000 bytes. A Studio project is not a viewer snapshot.{" "}
        <a href="/docs/snapshots">Get a snapshot</a>
      </p>
      <h2 id="status">What visitors see</h2>
      <div className="load-states">
        {[
          ["Loading", "Loading track…", "Your page supplies a message."],
          ["Ready", "", "The viewer takes over the container."],
          ["Failed", "Track unavailable", "Keep a retry action on the page."],
        ].map(([label, message, text]) => (
          <div key={label}>
            <div className={message ? "" : "guide-image daylight"}>
              {message}
            </div>
            <b>{label}</b>
            {text}
          </div>
        ))}
      </div>
      <p>
        Start with the Quick start page. Replace main.js with this example. The
        host owns the status message while the promise is pending. A failed
        initial load rejects before the viewer mounts.
      </p>
      <Code
        value={`${imports}
const host = document.querySelector("#track");
async function load() {
  host.textContent = "Loading track…";
  try {
    return await mountTrack(host, {
      source: "./track.snapshot.json"
    });
  } catch (error) {
    const retry = document.createElement("button");
    retry.textContent = "Try again";
    retry.onclick = load;
    host.replaceChildren("Track unavailable. ", retry);
    console.error(error);
  }
}
await load();`}
      />
      <h2 id="replace">Replace the track</h2>
      <p>
        Keep the handle returned by a successful mount. Await{" "}
        <code>viewer.setSource(nextSource)</code> with any source above. It
        preserves display options and returns true on success. A newer request
        or a destroyed viewer makes the older request return false. If the
        latest load rejects, the previous track remains visible. Report that
        error outside the viewer.
      </p>
      <Next
        hint="Choose the surroundings for your course."
        href="/docs/scenes"
        label="Scenes and camera"
      />
    </>
  );
}
export function Scenes() {
  return (
    <>
      <h2 id="scenes">Scenes</h2>
      <div className="scene-pair">
        {(["grid", "daylight", "hall", "alkmaar"] as const).map((name) => (
          <Scene name={name} key={name} />
        ))}
      </div>
      <p className="guide-note">
        Set <code>initialView</code> to <code>{'"3d"'}</code>. With{" "}
        <code>{'scene3D: "auto"'}</code> the viewer uses the saved venue or
        Grid. Change scenes after mounting with{" "}
        <code>viewer.update({'{ scene3D: "hall" }'})</code>.
      </p>
      <h2 id="size">Larger courses</h2>
      <p>
        The venue surrounds the centre of the field without rescaling the gates.
        A large course can extend outside the building. Compare{" "}
        <a href={gridLink}>Grid</a> with{" "}
        <a href={sportLink}>Sportpaleis Alkmaar</a> on the same flight circuit.
        If positions look right on Grid, check whether the field fits the venue
        before moving obstacles.
      </p>
      <h2 id="opening">Opening camera</h2>
      <p>
        Set camera3D in metres. In each triple the first and third coordinates
        match the plan. The middle coordinate is the height. Aim at the middle
        of the course and leave space around the edges.
      </p>
      <div className="scene-pair">
        <Code value={JSON.stringify({ camera3D: wideCamera }, null, 2)} />
        <div
          className="guide-image plan"
          role="img"
          aria-label="Overhead track plan with the Race Line and gates"
        />
      </div>
      <h2 id="phones">On phones</h2>
      <p>
        Measure the container before mounting. For a tall, narrow element, move
        the camera higher and farther back while keeping the same target. In
        this example use position{" "}
        <code>{JSON.stringify(narrowCamera?.position)}</code> for a phone.
      </p>
      <Next
        hint="Try the opening camera on the sample."
        href={playgroundPath(quickStart.track.id, {
          ...sport,
          camera3D: wideCamera,
        })}
        label="Open the Playground"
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
        Replace main.js in the <a href="/docs/quick-start">Quick start</a>. To
        give visitors your own reset button, call{" "}
        <code>viewer.resetOverview()</code> when they press it.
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
