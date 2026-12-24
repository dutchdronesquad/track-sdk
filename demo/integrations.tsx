import { useHydrated } from "@tanstack/react-router";
import { useNarrow } from "./portal-settings";
import { useState } from "react";
import { HeaderIcon } from "./header-icon";
import { ExampleCode } from "./example-panels";
import { projects } from "./race-event/model";
import raceImage from "./assets/portal/sh-race.webp";
import "./integrations.css";

const methods: {
  name: string;
  hint: string;
  change: string;
  availability: string;
  write: Record<string, string>;
  read: Record<string, string>;
}[] = [
  {
    name: "Static file",
    hint: "Export once and host the file.",
    change: "Visitors see a change when you replace the file.",
    availability: "Nothing depends on TrackDraw.",
    write: { Shell: "cp qualifying.json public/tracks/qualifying.json" },
    read: {
      JavaScript:
        'await mountTrack("#track", { source: "/tracks/qualifying.json" });',
    },
  },
  {
    name: "Published copy",
    hint: "An organiser decides. Best for events.",
    change: "Visitors see a change when someone publishes.",
    availability: "If TrackDraw is down, the copy stays.",
    write: {
      Laravel: `$snapshot = $trackdraw->snapshot($projectId);

Storage::disk('private')
    ->put('qualifying.json', json_encode($snapshot));`,
      TypeScript: `const snapshot = await trackdraw.snapshot(projectId);
await privateStore.put("qualifying.json", JSON.stringify(snapshot));`,
      curl: 'curl --fail -H "Authorization: Bearer $TRACKDRAW_TOKEN" "https://trackdraw.app/api/v1/projects/$PROJECT_ID/viewer-snapshot"',
    },
    read: {
      Laravel: `Gate::authorize('view', $event);

return Storage::disk('private')
    ->json('qualifying.json');`,
      TypeScript: `await authorize("view", event);
return privateStore.get("qualifying.json");`,
      curl: 'curl --fail "$EVENT_URL/tracks/qualifying.json"',
    },
  },
  {
    name: "Latest version",
    hint: "For internal tools.",
    change: "Visitors see every save, drafts too.",
    availability: "If TrackDraw is down, there is no track.",
    write: { Laravel: "$round->update(['project_id' => $projectId]);" },
    read: {
      Laravel: `Gate::authorize('viewDrafts', $event);
return response()->json($trackdraw->snapshot($round->project_id));`,
    },
  },
];

function PublishingDemo() {
  const [selected, select] = useState(projects[0]);
  const [saved, publish] = useState<typeof selected>();
  return (
    <div className="integration-art">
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
            <span>{`Rev. ${p.revision}`}</span>
          </label>
        ))}
        <button disabled={saved === selected} onClick={() => publish(selected)}>
          {saved === selected ? "Published" : "Publish"}
        </button>
      </div>
      <svg
        aria-hidden="true"
        width="110"
        height="60"
        viewBox="0 0 110 60"
        fill="none"
      >
        <defs>
          <linearGradient id="publish-flow">
            <stop stopColor="#2f6bff" />
            <stop offset=".55" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#ff7a2f" />
          </linearGradient>
        </defs>
        <path
          d="M9 14C40 14 68 44 101 44"
          stroke="url(#publish-flow)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle
          cx="9"
          cy="14"
          r="6"
          fill="var(--td-surface)"
          stroke="#2f6bff"
          strokeWidth="3"
        />
        <circle
          cx="101"
          cy="44"
          r="6"
          fill="#0c1219"
          stroke="#ff7a2f"
          strokeWidth="3"
        />
      </svg>
      <div className="publish-line" aria-hidden="true" />
      <a className="mini-server" href="/integrations/race-event?view=Backend">
        <span>
          <strong>Your server</strong>
          <span>
            <HeaderIcon name="lock" size={14} /> Keeps the API key
          </span>
        </span>
        <code>
          <span>GET</span>viewer-snapshot<span>200</span>
        </code>
        <code>
          <span>PUT</span>qualifying.json<span>Stored</span>
        </code>
        {saved && (
          <span role="status">
            Simulated · {saved.title} · Rev. {saved.revision}
          </span>
        )}
      </a>
      <div className="publish-line" aria-hidden="true" />
      <a className="race-picture" href="/integrations/race-event?view=Frontend">
        <img
          src={raceImage}
          alt="The published track on a race event website"
        />
      </a>
    </div>
  );
}
export function Integrations() {
  const narrow = useNarrow();
  const ready = useHydrated();
  const [method, set] = useState(methods[1]);
  return (
    <main className="portal-width sample-page integrations">
      <section className="integration-intro">
        <div>
          <h1>Connect TrackDraw to your application</h1>
          <p>
            Your organiser picks the track, your server keeps a copy, and
            visitors see it on a page that looks like yours.
          </p>
          <div className="sample-links">
            <a
              className="sample-button primary"
              href="/integrations/race-event"
            >
              Open the race event
            </a>
            <a className="sample-button" href="/docs/backend">
              Backend guide
            </a>
          </div>
        </div>
        <PublishingDemo />
      </section>
      <section>
        <h2>How should a track reach your visitors?</h2>
        <div className="methods">
          {methods.map((m) => (
            <label key={m.name}>
              <strong>
                {m.name}
                <input
                  type="radio"
                  name="delivery"
                  checked={m === method}
                  onChange={() => set(m)}
                />
              </strong>
              <span>{m.hint}</span>
              <span>
                {m.change}
                <br />
                {m.availability}
              </span>
            </label>
          ))}
        </div>
        <div className="method-examples" key={method.name}>
          <div>
            <h3>When someone publishes</h3>
            <ExampleCode
              files={
                ready && narrow && method === methods[1]
                  ? {
                      ...method.write,
                      Laravel: `$snapshot = $trackdraw
    ->snapshot($projectId);

Storage::disk('private')->put(
    'qualifying.json',
    json_encode($snapshot)
);`,
                    }
                  : method.write
              }
            />
          </div>
          <div>
            <h3>When a visitor opens the page</h3>
            <ExampleCode files={method.read} />
          </div>
        </div>
      </section>
      <nav aria-label="Integration resources">
        {[
          [
            "/docs/backend",
            "Connect your backend",
            "API keys, projects and what to do when a request fails",
          ],
          [
            "/integrations/race-event",
            "Race event example",
            "The whole flow in Laravel, Inertia and React",
          ],
          ["/docs/rest-api", "REST API", "For any other language"],
        ].map(([href, name, detail]) => (
          <a key={href} href={href}>
            {name}
            <span>{detail}</span>
          </a>
        ))}
      </nav>
    </main>
  );
}
