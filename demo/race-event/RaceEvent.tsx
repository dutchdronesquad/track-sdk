import { useMemo, useState } from "react";
import { LockKeyhole, Play, TriangleAlert } from "lucide-react";
import type { MountTrackOptions } from "@trackdraw/viewer";
import { Code, Screen, useViewer } from "../portal-viewer";
import { useNarrow } from "../portal-settings";
import {
  draft,
  eventProps,
  initialRace,
  rounds,
  scenes,
  stages,
  steps,
  transition,
  type Copy,
  type Race,
  type Round,
  type Scene,
} from "./model";
import { laravel, reactExample } from "./code";
import "./event.css";
const views = ["Management", "Backend", "Frontend"] as const;
type View = (typeof views)[number];
const actions = ["choose", "publish", "edit", "fail", "retry"] as const;

function Track({ copy, round }: { copy: Copy; round?: Round }) {
  const narrow = useNarrow();
  const options = useMemo<MountTrackOptions>(() => {
    const { width, height } = copy.snapshot.design.field;
    const d = Math.max(width, height) * (narrow ? 1.25 : 0.83);
    return {
      source: copy.snapshot,
      scene3D: copy.scene,
      initialView: "3d",
      show3DAxes: false,
      showViewControls: false,
      showCameraControls: false,
      flyThrough: round ? { showControls: false } : undefined,
      camera3D: {
        target: [width / 2, 0, height / 2],
        position: [width / 2 - d * 0.24, d, height / 2 + d],
      },
    };
  }, [copy.snapshot, copy.scene, narrow, round]);
  const { state, host, error, handle } = useViewer(options);
  const flying =
    state?.cameraMode === "flight" || state?.cameraMode === "paused";
  return (
    <div className="race-track">
      <Screen state={state} host={host} error={error} />
      {!state && !error && <span role="status">Loading track…</span>}
      {round && (
        <div className="race-controls">
          <button
            disabled={
              !flying &&
              (!state?.cameraReady ||
                !state.flightAvailable ||
                state.view !== "3d")
            }
            onClick={() =>
              flying
                ? handle.current?.flight.stop()
                : handle.current?.flight.play()
            }
          >
            <Play size={13} />
            {flying
              ? "Stop flight"
              : "Fly " + (round === "Final" ? "the final" : "qualifying")}
          </button>
          {(["3d", "2d"] as const).map((view) => (
            <button
              key={view}
              aria-pressed={state?.view === view}
              disabled={
                !state || flying || (view === "3d" && !state.available3D)
              }
              onClick={() => handle.current?.update({ view })}
            >
              {view.toUpperCase()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Backend({ race }: { race: Race }) {
  const [file, select] = useState<keyof typeof laravel>(
    "EventTrackController.php"
  );
  return (
    <section className="race-backend">
      <div>
        <div className="lab-between">
          <h2>Requests</h2>
          <small>Newest first, simulated</small>
        </div>
        <ol>
          {race.requests.map((req, i) => (
            <li key={i}>
              <div className="lab-between">
                {req.from}
                <strong
                  className={req.result.startsWith("Timed") ? "timeout" : ""}
                >
                  {req.result}
                </strong>
              </div>
              <code>{req.path}</code>
              {req.detail}
            </li>
          ))}
        </ol>
        <p>
          The key stays on your server. Only a complete, validated snapshot
          replaces the published copy.
        </p>
      </div>
      <div>
        <div className="lab-tabs">
          {(Object.keys(laravel) as (keyof typeof laravel)[]).map((name) => (
            <button
              key={name}
              aria-pressed={name === file}
              onClick={() => select(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <Code value={laravel[file]} />
        <p>
          Laravel excerpts. Your app supplies the policies, models and private
          disk. The snapshot adapter must strip project metadata, convert keys
          to camelCase and validate the viewer schema.
        </p>
        <h2>What the page receives</h2>
        <p>
          Inertia props contain the published title, URL and revision. No API
          key or project ID.
        </p>
        <Code value={JSON.stringify(eventProps(race), null, 2)} />
      </div>
    </section>
  );
}
function Frontend({
  race,
  round,
  select,
}: {
  race: Race;
  round: Round;
  select: (round: Round) => void;
}) {
  const copy = race.entries[round].saved!;
  return (
    <section className="race-frontend">
      <div className="event-window">
        <div className="address">
          <LockKeyhole size={14} />
          lowland-open.example
        </div>
        <header>
          <h2>Lowland Open 2027</h2>Saturday 6 March, Breakwater Quay
        </header>
        <div className="event-content">
          <div className="rounds">
            {rounds.map(
              (r) =>
                race.entries[r].saved && (
                  <button
                    key={r}
                    aria-pressed={r === round}
                    onClick={() => select(r)}
                  >
                    {r}
                  </button>
                )
            )}
          </div>
          <div>
            <Track
              key={round + copy.snapshot.snapshotId}
              copy={copy}
              round={round}
            />
            <strong>{copy.title}</strong> · Revision {copy.revision}
          </div>
          <aside>
            <h3>Saturday</h3>
            {[
              ["09:00", "Practice"],
              ["10:00", "Qualifying"],
              ["14:30", "Final"],
              ["16:00", "Prizes"],
            ].map(([time, label]) => (
              <div key={time}>
                <strong>{time}</strong>
                {label}
              </div>
            ))}
          </aside>
        </div>
      </div>
      <p role="status">
        This page shows revision {copy.revision} from your own storage. It made
        no request to TrackDraw.
      </p>
      <div className="race-notes">
        <div>
          <h3>Loading</h3>
          <p>
            The title and schedule appear first. React then loads the saved
            track.
          </p>
        </div>
        <div>
          <h3>Another round</h3>
          <p>
            Start with one snapshot. Publish the final separately to add a
            second round without replacing qualifying.
          </p>
        </div>
        <div>
          <h3>Leaving the page</h3>
          <p>
            Changing rounds or leaving the page cancels pending loads and
            destroys the old viewer.
          </p>
        </div>
      </div>
      <details>
        <summary>
          React example · Loading, views and flight <span>Preview</span>
        </summary>
        <p>
          Use the viewer from the <a href="/docs/events#events">SDK preview</a>{" "}
          for flight controls. Pass the Inertia props shown in Backend.
        </p>
        <Code value={reactExample} />
      </details>
    </section>
  );
}
export function RaceEvent({
  initialView = "Management",
}: {
  initialView?: View;
}) {
  const [race, setRace] = useState(initialRace);
  const [view, setView] = useState<View>(initialView);
  const [round, setRound] = useState<Round>("Final");
  const [visitor, setVisitor] = useState<Round>("Qualifying");
  const entry = race.entries[round];
  const project = draft(race, round);
  const stage = stages.indexOf(entry.stage);
  const saved = entry.saved;
  function act(action: Parameters<typeof transition>[2]) {
    setRace((previous) => transition(previous, round, action));
    if (action.type === "publish" || action.type === "retry") setVisitor(round);
  }
  function read(r: Round) {
    setVisitor(r);
    setRace((previous) => transition(previous, r, { type: "read" }));
  }
  function open(next: View) {
    if (next === "Frontend" && view !== next) read(saved ? round : visitor);
    setView(next);
  }
  function advance(index: number) {
    const type = actions[index];
    if (type === "choose") {
      act({ type, id: entry.id });
      setView("Management");
    } else act({ type });
  }
  return (
    <main className="portal-width race-event">
      <a href="/integrations">Integrations</a>
      <div className="lab-between">
        <div>
          <h1>Race event with Laravel and React</h1>
          <p>
            One fictional event, seen from three sides. All requests are
            simulated in this page.
          </p>
        </div>
        <div className="lab-tabs">
          {views.map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => open(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <nav className="steps" aria-label={round + " publication steps"}>
        {steps.map((label, i) => (
          <button
            key={label}
            aria-current={i === stage ? "step" : undefined}
            disabled={
              i === 0 ? stage === 0 && view === "Management" : i !== stage + 1
            }
            className={i <= stage ? "reached" : ""}
            onClick={() => advance(i)}
          >
            {label}
          </button>
        ))}
      </nav>
      {view === "Management" ? (
        <section className="management">
          <aside>
            <strong>Lowland Open 2027</strong>
            {rounds.map((r) => {
              const published = race.entries[r].saved;
              return (
                <button
                  key={r}
                  aria-pressed={round === r}
                  onClick={() => setRound(r)}
                >
                  {r}
                  <small>
                    {published
                      ? published.title + ", revision " + published.revision
                      : "Not published"}
                  </small>
                </button>
              );
            })}
          </aside>
          <div>
            <h2>{round}</h2>
            <p role="status">
              {saved
                ? "Visitors see " +
                  saved.title +
                  ", revision " +
                  saved.revision +
                  "."
                : "Choose a project and publish it to make this round visible."}{" "}
              {entry.stage === "edited" || entry.stage === "failed"
                ? "Revision " + project.revision + " is ready in Studio."
                : ""}
            </p>
            {entry.stage === "failed" && (
              <div className="failed" role="alert">
                <TriangleAlert size={18} />
                <span>
                  <strong>TrackDraw did not respond.</strong> Visitors still see
                  revision {saved?.revision}. Nothing was changed.
                </span>
                <button
                  className="lab-button"
                  onClick={() => act({ type: "retry" })}
                >
                  Try again
                </button>
              </div>
            )}
            <div className="management-grid">
              <div>
                <h3>TrackDraw project</h3>
                {race.projects.map((p) => (
                  <label key={p.id} aria-label={p.title}>
                    <input
                      type="radio"
                      name="project"
                      checked={entry.id === p.id}
                      onChange={() => act({ type: "choose", id: p.id })}
                    />
                    <span>
                      <strong>{p.title}</strong>
                      <small>Revision {p.revision}</small>
                    </span>
                  </label>
                ))}
                <p>Only projects your API key may read are listed.</p>
              </div>
              <div>
                <h3>Preview of revision {project.revision}</h3>
                <Track
                  key={project.snapshot.snapshotId}
                  copy={{ ...project, scene: entry.scene }}
                />
                <div className="lab-between">
                  <div className="lab-tabs">
                    {(Object.keys(scenes) as Scene[]).map((scene) => (
                      <button
                        key={scene}
                        aria-pressed={scene === entry.scene}
                        onClick={() => {
                          if (scene !== entry.scene)
                            act({ type: "scene", scene });
                        }}
                      >
                        {scenes[scene]}
                      </button>
                    ))}
                  </div>
                  {stage === 0 && (
                    <button
                      className="lab-button hot"
                      onClick={() => act({ type: "publish" })}
                    >
                      Publish revision {project.revision}
                    </button>
                  )}
                  {stage === 1 && (
                    <button
                      className="lab-button hot"
                      onClick={() => act({ type: "edit" })}
                    >
                      Simulate a track edit
                    </button>
                  )}
                  {stage === 2 && (
                    <button
                      className="lab-button hot"
                      onClick={() => act({ type: "fail" })}
                    >
                      Simulate failed refresh
                    </button>
                  )}
                  {stage === 4 && (
                    <button className="lab-button" onClick={() => advance(0)}>
                      Choose another track
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : view === "Backend" ? (
        <Backend race={race} />
      ) : (
        <Frontend race={race} round={visitor} select={read} />
      )}
    </main>
  );
}
