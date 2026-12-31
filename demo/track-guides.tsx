import grid from "./assets/portal/grid-light.webp";
import daylight from "./assets/portal/qs-light.webp";
import hall from "./assets/portal/qs-dark.webp";
import alkmaar from "./assets/portal/alk-light.webp";
import plan from "./assets/portal/plan-light.webp";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { useMemo, useRef, useState } from "react";
import { Snippet } from "./guide-code";
import { HeaderIcon } from "./header-icon";
import { playgroundPath } from "./portal-model";
import { useViewer } from "./portal-viewer";
import { projects } from "./race-event/model";
import "./track-guides.css";

const sources = [
  [
    '"/final.snapshot.json"',
    "The file is on your site, or behind a route of your own",
  ],
  ['"/final.tdviewer.zip"', "The page must work offline"],
  ["snapshot", "You already have the object, for example from your server"],
  ["file", "A visitor chose a file. Nothing is uploaded"],
];
const loading = `try {
  const viewer = await mountTrack("#track", { source, signal });
} catch (error) {
  if (signal.aborted) return;
  showMessage("The track could not be loaded. Try again later.");
  console.error(error);
}`;
const replace = `async function show(url: string) {
  try {
    const replaced = await viewer.setSource(url);
    if (replaced) message.textContent = "";
    // false: a newer request won
  } catch {
    message.textContent = "This track could not be loaded.";
  }
}`;
function TrackPreview({ file }: { file?: File }) {
  const options = useMemo(
    () => ({
      source: file ?? projects[0].snapshot,
      initialView: "2d" as const,
    }),
    [file]
  );
  const { host, error, state } = useViewer(options);
  return (
    <div className="track-preview">
      <div ref={host} />
      {error ? (
        <span role="alert">{error}</span>
      ) : (
        !state && <span role="status">Loading track…</span>
      )}
    </div>
  );
}
function LoadStates() {
  const [retry, setRetry] = useState(false);
  return (
    <div className="load-states">
      <figure>
        <div>Loading track…</div>
        <figcaption>
          <h3>Loading</h3>
          <p>Your own message, until the promise resolves.</p>
        </figcaption>
      </figure>
      <figure>
        <div>
          <img alt="Apex Circuit" className="track-ready" src={daylight} />
        </div>
        <figcaption>
          <h3>Ready</h3>
          <p>mountTrack() gives you the viewer.</p>
        </figcaption>
      </figure>
      <figure>
        {retry ? (
          <TrackPreview />
        ) : (
          <div>
            <HeaderIcon name="warning" size={22} />
            The track could not be loaded.
            <button type="button" onClick={() => setRetry(true)}>
              Try again
            </button>
          </div>
        )}
        <figcaption>
          <h3>{retry ? "Retry" : "Failed"}</h3>
          <p>
            {retry
              ? "The sample opens in the same element."
              : "The promise rejects. Your page decides what to show."}
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
export function LocalTrack({
  hint = "Test with a track of your own. It stays in your browser.",
}: {
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  return (
    <>
      <div className="track-action">
        {hint}
        <input
          ref={input}
          hidden
          type="file"
          accept=".json,.zip"
          aria-label="Snapshot or archive"
          onChange={(event) => {
            const next = event.target.files?.[0];
            event.target.value = "";
            if (next) setFile(next);
          }}
        />
        <button type="button" onClick={() => input.current?.click()}>
          Open your own file
        </button>
      </div>
      {file && (
        <div className="local-track">
          <div>
            <strong>{file.name}</strong>
            <button type="button" onClick={() => setFile(undefined)}>
              Close
            </button>
          </div>
          <TrackPreview file={file} />
        </div>
      )}
    </>
  );
}
export function LoadingTracks() {
  return (
    <>
      <div id="sources" role="table" aria-label="Sources">
        <div role="row">
          <span role="columnheader">Pass this as source</span>
          <span role="columnheader">When</span>
        </div>
        {sources.map(([name, when]) => (
          <div key={name} role="row">
            <span role="cell">
              <code>{name}</code>
            </span>
            <span role="cell">{when}</span>
          </div>
        ))}
      </div>
      <div className="track-note">
        {
          "JSON may be up to 4 MB, an archive up to 64 MB. A Studio project is a different format and is rejected. "
        }
        <a href="/docs/snapshots">Get a snapshot</a>
      </div>
      <section>
        <h2 id="status">What visitors see</h2>
        <p>
          The element stays empty until the track is ready. Show something in
          it.
        </p>
        <LoadStates />
        <Snippet code={loading} />
      </section>
      <section>
        <h2 id="replace">Replace the track</h2>
        <p>
          Keep the viewer and change its source. Settings stay, and if the new
          track fails the old one stays on screen.
        </p>
        <Snippet code={replace} focus={/viewer\.setSource/} />
      </section>
      <LocalTrack />
    </>
  );
}

const pictures = { grid, daylight, hall, alkmaar };
const scenes = [
  ["grid", "For tools and analysis"],
  ["daylight", "An outdoor field"],
  ["hall", "A sports hall"],
  ["alkmaar", "Sportpaleis Alkmaar"],
] as const;
const camera3D = {
  position: [23, 32, 48],
  target: [23, 0, 16],
} satisfies PresentationOptions["camera3D"];
const cameraCode = `camera3D: {
  position: [${camera3D.position.join(", ")}],
  target: [${camera3D.target.join(", ")}],
}`;
function CameraPlan() {
  return (
    <figure className="camera-plan">
      <div>
        <img src={plan} alt="Plan of Apex Circuit with the camera position" />
        <svg aria-hidden viewBox="0 0 400 262">
          <path
            d="M200 236 L200 137"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
          <circle
            cx="200"
            cy="133"
            r="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="200" cy="238" r="7" fill="currentColor" />
        </svg>
      </div>
      <figcaption>
        <span>position</span>
        <span>target</span>
      </figcaption>
    </figure>
  );
}
export function Scenes() {
  return (
    <>
      <div id="scenes">
        {scenes.map(([scene, description]) => (
          <figure key={scene}>
            <a
              href={playgroundPath("apex-circuit", {
                initialView: "3d",
                scene3D: scene,
              })}
              aria-label={"Open " + scene + " in the Playground"}
            >
              <img alt={scene} className={scene} src={pictures[scene]} />
            </a>
            <figcaption>
              <code>{JSON.stringify(scene)}</code>
              {description}
            </figcaption>
          </figure>
        ))}
      </div>
      <Snippet code={'viewer.update({ scene3D: "hall" });'} />
      <div className="track-note">
        <code>{'"auto"'}</code> is the default. It uses the venue saved with the
        track, or the grid when there is none.
      </div>
      <section>
        <h2 id="size">When a course is larger than the venue</h2>
        <p>
          The viewer centres the course and keeps its true size, because gate
          sizes must stay right. A larger course sticks out. Look at the same
          track in <code>grid</code> to see if the scene or the track is the
          cause.
        </p>
      </section>
      <section>
        <h2 id="opening">Set the opening camera</h2>
        <p>
          Positions are in metres. The first and third number match the plan,
          the second is height.
        </p>
        <div className="camera-example">
          <div>
            <Snippet code={cameraCode} />
            <p>
              For a course of w by h metres, start with [w / 2, w * 0.7, h *
              1.5] and look at the middle.
            </p>
          </div>
          <CameraPlan />
        </div>
      </section>
      <section>
        <h2 id="phones">On phones</h2>
        <p>
          A narrow element needs more distance. Pick the camera before you
          mount.
        </p>
        <Snippet
          code={`const narrow = host.clientWidth < host.clientHeight * 1.2;
const camera3D = narrow ? phoneCamera : wideCamera;`}
        />
      </section>
      <div className="track-action">
        Find a camera by moving the track, then copy it.
        <a
          href={playgroundPath("apex-circuit", {
            initialView: "3d",
            scene3D: "daylight",
            camera3D,
          })}
        >
          Open the Playground
        </a>
      </div>
    </>
  );
}
