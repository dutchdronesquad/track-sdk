import { useMemo, useState } from "react";
import { HeaderIcon } from "../header-icon";
import { ExampleCode } from "../example-panels";
import type { MountTrackOptions } from "@trackdraw/viewer";
import { Code, Screen, useViewer } from "../portal-viewer";
import { useNarrow } from "../portal-settings";
import {
  draft,
  eventProps,
  lapMetres,
  projects,
  raceForView,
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
    const breakwater = copy.id === "breakwater";
    const d = Math.max(width, height) * (narrow ? 1.25 : 0.83);
    const wide = round && !narrow;
    return {
      source: copy.snapshot,
      scene3D: copy.scene,
      initialView: "3d",
      show3DAxes: false,
      showResetControl: false,
      showScenePicker: false,
      showViewControls: false,
      showCameraControls: false,
      flyThrough: round ? { showControls: false } : undefined,
      camera3D: breakwater
        ? {
            target: [23, 0, wide ? 17 : 16.5],
            position: wide ? [23, 24, 46] : [23, 32, 48],
          }
        : {
            target: [width / 2, 0, height / 2],
            position: [width / 2 - d * 0.24, d, height / 2 + d],
          },
    };
  }, [copy.id, copy.snapshot, copy.scene, narrow, round]);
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
            <HeaderIcon name="play" size={14} />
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
const paths = {
  "EventTrackController.php": "app/Http/Controllers/Manage/",
  "TrackDraw.php": "app/Services/",
  "EventController.php": "app/Http/Controllers/",
  "EventPolicy.php": "app/Policies/",
};
function Backend({
  race,
  arm,
}: {
  race: Race;
  arm: (enabled: boolean) => void;
}) {
  const [file, select] = useState<keyof typeof laravel>(
    "EventTrackController.php"
  );
  return (
    <section className="race-backend">
      <div>
        <div className="request-heading">
          <h2>Requests</h2>
          <span>Newest first, simulated</span>
        </div>
        <ol aria-label="Simulated requests">
          {race.requests.map((req, i) => (
            <li key={i}>
              <div>
                {req.from}
                <strong
                  className={req.result.startsWith("Timed") ? "timeout" : ""}
                >
                  {req.result}
                </strong>
              </div>
              <code title={req.path}>{req.path}</code>
              {req.detail}
            </li>
          ))}
        </ol>
        <label className="fail-next">
          Let the next TrackDraw request fail
          <input
            type="checkbox"
            checked={!!race.failNext}
            onChange={(event) => arm(event.target.checked)}
          />
        </label>
      </div>
      <div>
        <div className="race-files">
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
        <ExampleCode
          key={file}
          files={{ [paths[file] + file]: laravel[file] }}
        />
        <h3>What the page receives</h3>
        <p>
          The published title, URL and revision. No API key and no project ID.
        </p>
        <ExampleCode
          files={{ "Inertia props": JSON.stringify(eventProps(race), null, 2) }}
        />
      </div>
    </section>
  );
}

function Lap({ copy }: { copy: Copy }) {
  const length = lapMetres(copy);
  return (
    <p>
      <strong>{copy.title}</strong>
      {length ? ", " + length + " m per lap. Orange means high." : null}
    </p>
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
          <HeaderIcon name="lock" size={14} />
          lowland-open.example
        </div>
        <header>
          <h2>Lowland Open 2027</h2>Saturday 6 March, Breakwater Quay
        </header>
        <div className="event-content">
          <div>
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
            <Track
              key={round + copy.snapshot.snapshotId}
              copy={copy}
              round={round}
            />
            <Lap copy={copy} />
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
            Title and schedule are on the page first. The viewer loads after
            that.
          </p>
        </div>
        <div>
          <h3>Another round</h3>
          <p>
            setSource() swaps the track and keeps the scene. If it fails, the
            old round stays.
          </p>
        </div>
        <div>
          <h3>Leaving the page</h3>
          <p>destroy() frees the 3D scene when Inertia opens another page.</p>
        </div>
      </div>
      <details className="race-source">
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
  const [race, setRace] = useState(() => raceForView(initialView));
  const [view, setView] = useState<View>(initialView);
  const [round, setRound] = useState<Round>("Final");
  const [visitor, setVisitor] = useState<Round>(
    initialView === "Management" ? "Qualifying" : "Final"
  );
  const entry = race.entries[round];
  const project = draft(race, round);
  const stage = stages.indexOf(entry.stage);
  const saved = entry.saved;
  // Management offers recovery while Backend highlights the failed request.
  const currentStep =
    entry.stage === "failed" && view === "Backend"
      ? stage
      : Math.min(stage + 1, steps.length - 1);
  function act(action: Parameters<typeof transition>[2]) {
    setRace((previous) => transition(previous, round, action));
    if (
      !race.failNext &&
      (action.type === "publish" || action.type === "retry")
    )
      setVisitor(round);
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
    <main className="portal-width race-event sample-page">
      <div className="race-intro">
        <a href="/integrations">Integrations</a>
        <div className="race-heading">
          <div>
            <h1>
              Race event<span> with Laravel and React</span>
            </h1>
            <p>
              One fictional event, seen from three sides.{" "}
              <span>All requests are simulated in this page.</span>
              <span>Requests are simulated.</span>
            </p>
          </div>
          <div
            className="race-tabs"
            role="group"
            aria-label="Views of the race event"
          >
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
              aria-current={i === currentStep ? "step" : undefined}
              disabled={
                i === 0 ? stage === 0 && view === "Management" : i !== stage + 1
              }
              className={i < currentStep || stage === 4 ? "reached" : ""}
              onClick={() => advance(i)}
            >
              <span aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </div>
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
            <div className="round-title">
              <h2>{round}</h2>
              <p role="status">
                {saved
                  ? "Visitors see " +
                    saved.title +
                    ", revision " +
                    saved.revision +
                    "."
                  : "Choose a project and publish it to make this round visible."}{" "}
                {saved &&
                (entry.stage === "edited" || entry.stage === "failed") &&
                saved.id === project.id &&
                saved.revision !== project.revision
                  ? "Revision " + project.revision + " is ready in Studio."
                  : ""}
              </p>
            </div>
            {entry.stage === "failed" && (
              <div className="failed" role="alert">
                <HeaderIcon name="warning" size={20} />
                <span>
                  <strong>TrackDraw did not respond.</strong>{" "}
                  {saved
                    ? "Visitors still see revision " + saved.revision + "."
                    : "This round is still unpublished."}{" "}
                  Nothing was changed.
                </span>
                <button
                  className="sample-button"
                  onClick={() => act({ type: "retry" })}
                >
                  Try again
                </button>
              </div>
            )}
            <div className="management-grid">
              <div>
                <h3>TrackDraw project</h3>
                {race.projects.map((p, i) => (
                  <label key={p.id} aria-label={p.title}>
                    <input
                      type="radio"
                      name="project"
                      checked={entry.id === p.id}
                      onChange={() => act({ type: "choose", id: p.id })}
                    />
                    <span>
                      <strong>{p.title}</strong>
                      <small>
                        Revision {p.revision}, saved{" "}
                        {p.revision !== projects[i].revision
                          ? "just now"
                          : ["11 Feb, 09:30", "20 Feb, 14:15", "19 Jan, 21:15"][
                              i
                            ]}
                      </small>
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
                <div className="preview-actions">
                  <div
                    className="race-tabs"
                    role="group"
                    aria-label="Preview scene"
                  >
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
                  {(stage === 0 || stage === 3) && (
                    <button
                      className="sample-button primary"
                      onClick={() =>
                        act({ type: stage === 3 ? "retry" : "publish" })
                      }
                    >
                      Publish revision {project.revision}
                    </button>
                  )}
                  {stage === 1 && (
                    <button
                      className="sample-button primary"
                      onClick={() => act({ type: "edit" })}
                    >
                      Simulate a track edit
                    </button>
                  )}
                  {stage === 2 && (
                    <button
                      className="sample-button primary"
                      onClick={() => act({ type: "fail" })}
                    >
                      Simulate failed refresh
                    </button>
                  )}
                  {stage === 4 && (
                    <button
                      className="sample-button"
                      onClick={() => advance(0)}
                    >
                      Choose another track
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : view === "Backend" ? (
        <Backend
          race={race}
          arm={(enabled) => act({ type: "armFailure", enabled })}
        />
      ) : (
        <Frontend race={race} round={visitor} select={read} />
      )}
    </main>
  );
}
