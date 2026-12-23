import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { guides } from "./guides";
import { Snippet } from "./guide-code";
import { ReferenceTable } from "./reference-table";
import { Code } from "./portal-viewer";
import { Comparison, Next } from "./viewer-guides";
import { answers, curl, paths } from "./backend-fixtures";
import php from "../examples/TrackDraw.php?raw";
import ts from "../examples/backend.ts?raw";
import cms from "../examples/cms.mjs?raw";
import "./backend-guides.css";

const event = (
  <Next
    hint="Try the simulated Laravel and React workflow."
    href="/integrations/race-event"
    label="Open the race event"
  />
);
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
const failures = [
  ["401", "Key expired or invalid", "Replace the key on the server."],
  [
    "404",
    "Missing or inaccessible project",
    "Stop syncing. Check team and access.",
  ],
  ["429", "Rate limit", "Wait at least Retry-After seconds."],
  ["Timeout or 5xx", "Temporary outage", "Retry later with bounded backoff."],
];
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
export function LivePinned() {
  return (
    <>
      <h2 id="compare">When edits appear</h2>
      <div className="revision-lines">
        {[
          ["Studio", "Saved edits", "7", "8", "9 · Draft", "10"],
          ["Live", "Next fetch", "7", "8", "9 · Draft", "10"],
          ["Pinned", "On approval", "7", "7", "7", "10"],
        ].map(([name, label, ...values]) => (
          <div key={name}>
            <div>
              <strong>{name}</strong>
              {label}
            </div>
            {values.map((v, i) => (
              <span
                key={i}
                className={
                  name === "Pinned" && [1, 2].includes(i) ? "held" : ""
                }
              >
                {v}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p>
        Revision 9 is unfinished. A live page can show it as soon as Studio
        saves it. Visitors to the pinned page still see 7 until an organiser
        publishes 10.
      </p>
      <Comparison
        headers={["", "Live", "Pinned"]}
        rows={[
          ["Edit appears", "Next authorised fetch", "Next publication"],
          ["Unfinished edits", "Visible", "Stay private"],
          ["API offline", "Unavailable", "Stored copy"],
          ["Best for", "Internal preview", "Public events"],
        ]}
      />
      <h2 id="pin">Publish a pinned copy</h2>
      <p>
        Use the <a href="/docs/backend#projects">server examples</a> with this
        presentation. Parse untrusted JSON with <code>parsePresentation</code>{" "}
        before resolving it. Reject invalid options and verify the source
        against the authorised selection.
      </p>
      <Code
        value={JSON.stringify(
          {
            version: 1,
            source: { type: "project", projectId: "harbour" },
            options: { scene3D: "alkmaar" },
          },
          null,
          2
        )}
      />
      <p>
        The preview helper below is <code>cms.mjs</code>. Laravel returns
        private REST data. Pass it to a trusted validator such as{" "}
        <code>viewerSnapshotFromApi</code> from{" "}
        <code>@trackdraw/schema/snapshot/api</code> in a server worker. Supply
        that validated snapshot to the same resolver for the approved project. A
        successful HTTP status alone is insufficient.
      </p>
      <Samples samples={{ [preview]: cms, Laravel: php }} />
      <p>
        Check renderer support and compare the resulting snapshot ID and
        presentation settings with the approved preview. Store the immutable
        snapshot under the event and its content ID. In one transaction check
        the approval is still current and switch the published record. Scope{" "}
        <code>loadSnapshot</code> to that event. A failed write must leave the
        old record readable.
      </p>
      <h2 id="refresh">Check for changes</h2>
      <p>
        Compare the <a href="/docs/rest-api#details">project revision</a> with
        the saved revision. A difference invites review. Never republish
        automatically. For a live preview, use <code>pin: false</code> and pass
        the server client to <code>readEvent</code> on each authorised read.
      </p>
      <p>
        When project access disappears, stop live reads and refreshes. Revoking
        a key cannot recall an existing copy. Serve it only while your
        publication rights and visitor permissions still allow it. Otherwise
        unpublish immediately. <a href="/cms">Try both policies →</a>
      </p>
      {event}
    </>
  );
}
export function RestApi() {
  return (
    <>
      <p>
        <a href="https://trackdraw.app/api/v1/openapi.json">
          Open the full OpenAPI contract ↗
        </a>
      </p>
      <table className="guide-table backend-routes">
        <thead>
          <tr>
            <th scope="col">Request</th>
            <th scope="col">What you get</th>
          </tr>
        </thead>
        <tbody>
          {paths.map((path, i) => (
            <tr key={path}>
              <th scope="row">
                <a href={"#" + guides["rest-api"].sections[i][0]}>
                  <b>GET</b> {path.replace("harbour", "{id}")}
                </a>
              </th>
              <td>
                {
                  [
                    "Key scope and account",
                    "One page of projects",
                    "Current revision",
                    "Track data for the viewer",
                  ][i]
                }
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Run these Bash examples on a trusted server with tracing disabled and
        the <a href="/docs/backend#backend">key configured</a>. They use a team
        key. Remove the team_id argument for personal projects. Replace harbour
        with an authorised project ID.
      </p>
      {paths.map((path, i) => {
        const [id, title] = guides["rest-api"].sections[i];
        return (
          <section className="rest-example" key={path}>
            <h2 id={id}>{title}</h2>
            <code>
              <b>GET</b> {path.replace("harbour", "{id}")}
            </code>
            <p>
              {
                [
                  "Check the account, permissions, expiry and project selection. This request takes no team parameter.",
                  "Use a limit from 1 to 100 (default 50). Start with cursor unset. While has_more is true, set the shell variable cursor to next_cursor and repeat with the same team.",
                  "Read revision here before publication. The list only contains summaries.",
                  "The data object contains the design, renderer requirements and asset references. Strip private provenance through validation before serving it. For offline textures use an archive.",
                ][i]
              }
            </p>
            <Samples
              samples={{
                curl: curl(i),
                "Response (200)": JSON.stringify(answers[i], null, 2),
              }}
            />
          </section>
        );
      })}
      <h2 id="errors">Errors</h2>
      <p>
        Read the HTTP status and application/problem+json code on the server.
        The examples use curl --fail to suppress error bodies. A 404 can also
        mean the key no longer has access.
      </p>
      <Code
        value={JSON.stringify(
          {
            title: "Not Found",
            status: 404,
            detail: "Project not found.",
            code: "not_found",
          },
          null,
          2
        )}
      />
      <Comparison
        headers={["Status", "Action"]}
        rows={[
          [
            "400",
            "Check parameters. Restart pagination for an invalid cursor.",
          ],
          ...failures.map(([status, , action]) => [status, action]),
        ]}
      />
      <p>
        Set a ten-second timeout. In the TypeScript preview, check
        TrackDrawApiError.code for timeout or http and read status and
        retryAfterSeconds for HTTP failures.
      </p>
      <Next
        hint="Use these requests in your CMS."
        href="/docs/backend"
        label="Connect your backend"
      />
    </>
  );
}
