import { Fragment, useState, useEffect } from "react";
import { useHydrated } from "@tanstack/react-router";
import { HeaderIcon } from "./header-icon";
import { Snippet } from "./guide-code";
import { ReferenceTable } from "./reference-table";
import { Code } from "./portal-viewer";

import { answers, curl, paths } from "./backend-fixtures";
import php from "../examples/TrackDraw.php?raw";
import ts from "../examples/backend.ts?raw";
import cms from "../examples/cms.mjs?raw";
import "./backend-guides.css";

const preview = "TypeScript (preview)";
function Samples({ samples }: { samples: Record<string, string> }) {
  const [active, setActive] = useState(Object.keys(samples)[0]);
  const ready = useHydrated();
  return (
    <div className="control-code backend-code">
      <div role="group" aria-label="Server example">
        {Object.keys(samples).map((key) => (
          <button
            key={key}
            disabled={!ready}
            aria-pressed={key === active}
            onClick={() => setActive(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <Code key={active} value={samples[active].trim()} />
    </div>
  );
}
const projects: Record<string, string> = {
  Laravel: php,
  [preview]: ts,
  curl: curl(1),
};
const laravelList = `$response = Http::baseUrl('https://trackdraw.app/api/v1')
    ->withToken(config('services.trackdraw.key'))
    ->acceptJson()
    ->timeout(10)
    ->get('projects', ['limit' => 50, 'cursor' => $cursor])
    ->throw();`;

export function Backend() {
  const [language, select] = useState("Laravel");
  const ready = useHydrated();
  return (
    <>
      <div className="backend-flow">
        <div>
          <h3>Management</h3>
          <p>Your organiser picks a project</p>
        </div>
        <span aria-hidden="true" />
        <div>
          <h3>Backend</h3>
          <p>Holds the key, stores the copy</p>
        </div>
        <span aria-hidden="true" />
        <div>
          <h3>Frontend</h3>
          <p>Loads the copy, never the key</p>
        </div>
      </div>
      <section>
        <h2 id="backend">1. Store the key on your server</h2>
        <p>
          In TrackDraw, open Account, then Integrations. Give the key only the
          projects it needs. Showing tracks needs <code>tracks:read</code>.
        </p>
        <Snippet
          heading=".env on your server"
          code={`TRACKDRAW_API_KEY=your-key
TRACKDRAW_TEAM_ID=only-for-a-team-key`}
        />
      </section>
      <section>
        <h2 id="projects">2. List the projects</h2>
        <div className="backend-code">
          <Snippet
            key={language}
            heading={Object.keys(projects).map((name) => (
              <button
                key={name}
                disabled={!ready}
                aria-pressed={name === language}
                onClick={() => select(name)}
              >
                {name}
              </button>
            ))}
            code={projects[language].trim()}
            display={language === "Laravel" ? laravelList : undefined}
          />
        </div>
        <Snippet
          heading="Example answer, fictional data"
          code={`{
  "data": [{ "id": "prj_harbour", "title": "Harbour Loop", "revision": 8 }],
  "pagination": { "next_cursor": null }
}`}
        />
      </section>
      <section>
        <h2 id="publish">3. Publish a copy</h2>
        <p id="frontend">
          Store the snapshot privately and check who may see the event before
          you serve it. Later edits in Studio stay out until someone publishes
          again. In the browser, viewerSnapshotFromApi() turns the REST answer
          into a viewer snapshot.
        </p>
        <Snippet
          heading="Publish"
          display={`$snapshot = $trackdraw->snapshot($projectId);   // may throw

Storage::disk('private')->put($path, json_encode($snapshot));
$round->update(['revision' => $project['revision']]);`}
          code={`// Use the TrackDraw service above after authorizing the approved revision.
$snapshot = $trackdraw->candidate($projectId, $project['revision']);

// Validate the candidate and write to a new private path before switching.
if (!Storage::disk('private')->put($path, json_encode($snapshot, JSON_THROW_ON_ERROR))) {
    throw new RuntimeException('Could not store snapshot');
}
$round->update(['revision' => $project['revision'], 'snapshot_path' => $path]);`}
        />
      </section>
      <section>
        <h2 id="failures">4. When a request fails</h2>
        <p>Never delete the last good copy because of an error.</p>
        <ReferenceTable
          id="backend-errors"
          headers={["Answer", "What happened", "What to do"]}
          rows={[
            [
              <strong key="401">401</strong>,
              "The key is missing, expired or revoked",
              "Create a new key. Keep showing the stored copy",
            ],
            [
              <strong key="404">404</strong>,
              "The key may not read this project",
              "Check project access. TrackDraw does not say it exists",
            ],
            [
              <strong key="429">429</strong>,
              "Too many requests",
              "Wait for Retry-After",
            ],
            [
              <strong key="timeout">Timeout</strong>,
              "TrackDraw or the network is down",
              "Keep the stored copy and try later",
            ],
          ]}
        />
      </section>
      <div className="track-action">
        See the whole flow with an organiser, a server and visitors.
        <a href="/integrations/race-event">Open the race event</a>
      </div>
    </>
  );
}
const timelines = [
  [
    "In Studio",
    "Someone keeps editing",
    ["Revision 7", "8", "9, unfinished", "10"],
  ],
  ["Live", "Visitors see every save", ["7", "8", "9, unfinished", "10"]],
  [
    "Pinned",
    "Visitors see what you published",
    ["7 published", null, null, "10 published"],
  ],
] as const;
const pinnedExample = `const project = await client.projects.get(projectId);
const snapshot = await client.projects.viewerSnapshot(projectId);

await storage.put(\`\${eventId}/\${snapshot.snapshotId}.json\`, snapshot);
await db.eventTracks.update(round, {
  projectId,
  revision: project.revision,
  snapshotId: snapshot.snapshotId,
  publishedAt: new Date(),
});`;
export function LivePinned() {
  const ready = useHydrated();
  const [language, select] = useState(preview);
  return (
    <>
      <div id="compare" className="revision-lines">
        {timelines.map(([title, hint, labels], i) => (
          <div key={title}>
            <div>
              <h3>{title}</h3>
              <p>{hint}</p>
            </div>
            <svg
              viewBox="0 0 640 56"
              role="img"
              aria-label={
                title + ": " + hint + ". " + labels.filter(Boolean).join(", ")
              }
            >
              <path d="M20 20H620" stroke="var(--td-border)" strokeWidth="2" />
              {i > 0 && (
                <path
                  d="M80 20H620"
                  stroke="var(--td-link)"
                  strokeWidth="4"
                  opacity=".55"
                />
              )}
              {labels.map((label, j) => {
                const x = [80, 250, 420, 560][j];
                return (
                  label && (
                    <Fragment key={x}>
                      <circle
                        cx={x}
                        cy="20"
                        r="6"
                        fill={i ? "var(--td-link)" : "var(--td-surface)"}
                        stroke={
                          i ? "var(--td-link)" : "var(--td-border-strong)"
                        }
                        strokeWidth="2"
                      />
                      <text
                        x={x}
                        y="46"
                        textAnchor="middle"
                        fontSize="13.5"
                        fill={i ? "var(--td-text)" : "var(--td-text-muted)"}
                      >
                        {label}
                      </text>
                    </Fragment>
                  )
                );
              })}
            </svg>
          </div>
        ))}
      </div>
      <ReferenceTable
        id="publishing-options"
        headers={["", "Pinned copy", "Live project"]}
        rows={[
          [
            <strong key="edits">An edit in Studio shows up</strong>,
            "When someone publishes",
            "On the next page load",
          ],
          [<strong key="leaks">Unfinished edits can leak</strong>, "No", "Yes"],
          [
            <strong key="offline">TrackDraw cannot be reached</strong>,
            "Your copy still works",
            "No track",
          ],
          [
            <strong key="use">Good for</strong>,
            "Events and public pages",
            "Internal previews",
          ],
        ]}
      />
      <section>
        <h2 id="pin">Publish a pinned copy</h2>
        <p>
          Write the new file first, then point your record at it. A failure at
          any step leaves the published track alone.
        </p>
        <div className="backend-code">
          <Snippet
            key={language}
            heading={[preview, "Laravel"].map((name) => (
              <button
                key={name}
                disabled={!ready}
                onClick={() => select(name)}
                aria-pressed={name === language}
              >
                {name}
              </button>
            ))}
            code={language === preview ? cms.trim() : php.trim()}
            display={language === preview ? pinnedExample : undefined}
          />
        </div>
      </section>
      <section>
        <h2 id="refresh">Tell organisers about a newer version</h2>
        <p>
          Compare the revision you stored with the one in the project. When it
          is higher, offer to publish again. The same snapshotId means the
          visible track did not change.
        </p>
      </section>
      <section>
        <h2 id="presentation">Store how it looks</h2>
        <p>
          Keep viewer settings next to the track, not inside it.
          parsePresentation() rejects keys, addresses and unknown fields.{" "}
          <span>Preview</span>
        </p>
        <Snippet
          code={`import { parsePresentation } from "@trackdraw/schema/presentation";

const record = parsePresentation({
  version: 1,
  source: { type: "snapshot", snapshotId: snapshot.snapshotId },
  options: { initialView: "3d", scene3D: "hall" },
});`}
        />
      </section>
      <section>
        <h2 id="gone">When the project is gone</h2>
        <p>
          A deleted project or a revoked key makes the next refresh fail. Your
          copy still works, so show the error to the organiser and leave the
          public page alone.
        </p>
      </section>
      <div className="track-action">
        Publish, refresh and break it on purpose, with fictional data.
        <a href="/integrations/race-event">Open the race event</a>
      </div>
    </>
  );
}

const requestLabels = [
  "Which projects this key may read",
  "List projects, newest first",
  "One project with its revision",
  "The saved design, ready for the viewer",
];
const requestIds = ["identity", "list-example", "details", "snapshot-example"];
function Requests() {
  const ready = useHydrated();
  const [active, setActive] = useState(-1);
  useEffect(() => {
    function reveal() {
      setActive(requestIds.indexOf(location.hash.slice(1)));
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <>
      <ReferenceTable
        id="requests"
        headers={["Request", "What you get"]}
        rows={paths.map((path, i) => [
          <button
            key={path}
            id={requestIds[i]}
            disabled={!ready}
            aria-expanded={active === i}
            aria-controls="request-example"
            onClick={() => setActive(active === i ? -1 : i)}
          >
            <b>GET</b>&nbsp; {path.replace("harbour", "{id}")}
          </button>,
          requestLabels[i],
        ])}
      />
      <div id="request-example">
        {active >= 0 && (
          <>
            <p>
              Run curl on your server only. For personal keys omit team_id. Use
              an authorised project ID instead of harbour.
            </p>
            <Samples
              key={active}
              samples={{
                curl: curl(active),
                "Response (200)": JSON.stringify(answers[active], null, 2),
              }}
            />
          </>
        )}
      </div>
    </>
  );
}
export function RestApi() {
  return (
    <>
      <a
        className="contract-link"
        href="https://trackdraw.app/api/v1/openapi.json"
      >
        <HeaderIcon name="file" size={16} />
        Full contract (OpenAPI)
      </a>
      <Requests />
      <section>
        <h2 id="request">Make a request</h2>
        <p>
          Send the key from your server only. With a team key, add team_id to
          every project request.
        </p>
        <Snippet
          heading="HTTP"
          code={`GET /api/v1/projects?limit=50
Host: trackdraw.app
Authorization: Bearer your-key
Accept: application/json`}
        />
      </section>
      <section>
        <h2 id="list">List projects</h2>
        <p>
          Ask for 1 to 100 at a time. Pass next_cursor as cursor to get the next
          page.
        </p>
        <Snippet
          heading="200, application/json"
          code={`{
  "data": [
    {
      "type": "project",
      "id": "prj_harbour",
      "title": "Harbour Loop",
      "field": { "width": 46, "height": 32, "unit": "m" },
      "shape_count": 14,
      "updated_at": "2027-02-11T09:30:00.000Z"
    }
  ],
  "pagination": { "limit": 50, "has_more": false, "next_cursor": null },
  "meta": { "api_version": "v1" }
}`}
        />
      </section>
      <section>
        <h2 id="snapshot">Get a viewer snapshot</h2>
        <p>
          Names are in snake_case. Give data to viewerSnapshotFromApi() from
          @trackdraw/schema before you pass it to the viewer.
        </p>
        <Snippet
          heading="200, shortened"
          code={JSON.stringify(answers[3], null, 2)}
          display={`{
  "data": {
    "type": "viewer_snapshot",
    "schema": "trackdraw.viewer-snapshot.v1",
    "source": { "type": "project", "id": "prj_harbour" },
    "snapshot_id": "sha256:…",
    "design": { "version": 2, "title": "Harbour Loop", "shapes": [] },
    "assets": []
  },
  "meta": { "api_version": "v1" }
}`}
        />
      </section>
      <section>
        <h2 id="errors">Errors</h2>
        <p>
          Every error has this shape. Use code in your program, not the text.
        </p>
        <div className="api-errors">
          <Snippet
            heading="application/problem+json"
            code={`{
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Too many requests for …",
  "code": "rate_limited"
}`}
          />
          <ReferenceTable
            id="api-status"
            headers={["code", "Status"]}
            rows={[
              ["bad_request", "400"],
              ["unauthorized", "401"],
              ["not_found", "404, also when the key may not read it"],
              ["rate_limited", "429, wait for Retry-After"],
              ["internal_error", "500"],
            ].map(([code, status]) => [<code key={code}>{code}</code>, status])}
          />
        </div>
      </section>
    </>
  );
}
