import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Code } from "./portal-viewer";
import { projects } from "./race-event/model";
import "./integrations.css";
const methods = [
  {
    name: "Static file",
    hint: "Export once and host the file.",
    text: "Visitors see a change when you replace the file. The page works independently of TrackDraw.",
    write:
      "// Copy the exported viewer snapshot into your public files.\npublic/tracks/qualifying.json",
    read: '<div id="track" style="height: 480px"></div>\n<!-- Use /tracks/qualifying.json as the Quick start source. -->',
  },
  {
    name: "Published copy",
    hint: "An organiser decides. Best for events.",
    text: "Visitors see a change when someone publishes. If TrackDraw is down, the copy stays.",
    write:
      "$snapshot = $trackDraw->snapshot($projectId);\nStorage::disk('private')->put($newPath, json_encode($snapshot, JSON_THROW_ON_ERROR));",
    read: "Gate::authorize('view', $event);\nreturn Storage::disk('private')->response($round->path);",
  },
  {
    name: "Latest version",
    hint: "For internal tools.",
    text: "Visitors see every save, drafts too. If TrackDraw is down, there is no track.",
    write:
      "// Save only the authorised project reference.\n$round->update(['project_id' => $projectId]);",
    read: "Gate::authorize('viewDrafts', $event);\nreturn response()->json($trackDraw->snapshot($round->project_id));",
  },
];
export function Integrations() {
  const [method, setMethod] = useState(methods[1]);
  const [selected, select] = useState(projects[0]);
  const [saved, publish] = useState<typeof selected>();
  return (
    <main className="portal-width integrations">
      <section className="integration-intro">
        <div>
          <h1>Connect TrackDraw to your application</h1>
          <p>
            Your organiser picks the track, your server keeps a copy, and
            visitors see it on a page that looks like yours.
          </p>
          <div className="lab-actions">
            <a className="lab-button hot" href="/integrations/race-event">
              Open the race event
            </a>
            <a className="lab-button" href="/docs/backend">
              Backend guide
            </a>
          </div>
        </div>
        <div className="integration-art">
          <div
            className="race-picture"
            role="img"
            aria-label="Example race website with an embedded track"
          />
          <div className="mini-publish">
            <strong>Track for qualifying</strong>
            {projects.slice(0, 2).map((p) => (
              <label key={p.id}>
                <input
                  type="radio"
                  name="sample"
                  checked={selected === p}
                  onChange={() => select(p)}
                />
                {p.title}
                <span>Rev. {p.revision}</span>
              </label>
            ))}
            <button
              className="lab-button hot"
              disabled={saved === selected}
              onClick={() => publish(selected)}
            >
              Publish
            </button>
          </div>
          <div className="mini-server" role="status">
            <strong>
              <LockKeyhole size={13} /> Your server · Simulated
            </strong>
            {saved ? (
              <>
                <div>GET viewer-snapshot · 200</div>
                <div>
                  {saved.title} · Rev. {saved.revision} stored
                </div>
              </>
            ) : (
              <div>Publish to store a private copy.</div>
            )}
          </div>
        </div>
      </section>
      <h2>How should a track reach your visitors?</h2>
      <div className="methods">
        {methods.map((m) => (
          <label key={m.name}>
            <input
              type="radio"
              name="delivery"
              checked={m === method}
              onChange={() => setMethod(m)}
            />
            <strong>{m.name}</strong>
            {m.hint}
            <p>{m.text}</p>
          </label>
        ))}
      </div>
      <div className="method-examples">
        <div>
          <h3>When someone publishes</h3>
          <Code value={method.write} />
        </div>
        <div>
          <h3>When a visitor opens the page</h3>
          <Code value={method.read} />
        </div>
      </div>
      <nav aria-label="Integration resources">
        {[
          [
            "/docs/backend",
            "Connect your backend",
            "API keys, projects and snapshots",
          ],
          [
            "/integrations/race-event",
            "Race event website",
            "The whole flow in Laravel, Inertia and React",
          ],
          [
            "/cms",
            "Compare live and pinned tracks",
            "Try editing a project after publishing",
          ],
        ].map(([href, name, detail]) => (
          <a key={href} href={href}>
            <strong>{name}</strong>
            <span>{detail}</span>
          </a>
        ))}
      </nav>
    </main>
  );
}
