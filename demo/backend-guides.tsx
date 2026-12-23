import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { guides } from "./guides";
import { github } from "./portal-shell";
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
function Step({ index }: { index: number }) {
  const [id, title] = guides.backend.sections[index];
  return (
    <h2 id={id}>
      <span>{index + 1}</span>
      {title}
    </h2>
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
export function Backend() {
  return (
    <>
      <div className="backend-flow">
        {[
          ["Management", "Choose and approve"],
          ["Backend", "Verify and store"],
          ["Frontend", "Show the copy"],
        ].map(([label, hint]) => (
          <div key={label}>
            <strong>{label}</strong>
            {hint}
          </div>
        ))}
      </div>
      <section className="steps">
        <Step index={0} />
        <p>
          For a fixed track, host an approved{" "}
          <a href="/docs/loading-tracks">static export</a> and replace the file
          when it changes. To let organisers pick tracks, give your server a{" "}
          <code>tracks:read</code> key for selected projects. Granting all
          projects includes future ones.
        </p>
        <p>
          Keep TRACKDRAW_API_KEY in your secret store. For team keys configure
          TRACKDRAW_TEAM_ID with the matching team. Omit it for personal keys.
          Check <a href="/docs/rest-api#identity">GET /me</a> from the server.
          Keep tokens out of URLs, logs, client environment variables and
          bundles.
        </p>
        <Code
          value={`// config/services.php
'trackdraw' => [
    'key' => env('TRACKDRAW_API_KEY'),
    'team_id' => env('TRACKDRAW_TEAM_ID'),
],`}
        />
        <Step index={1} />
        <p>
          Check the editor’s event permission first. Filter results to projects
          they can use in your CMS. Pass the opaque next cursor back unchanged
          for the next page. Stop when there are no more results.
        </p>
        <p>
          Laravel and curl use REST today. Save the service as{" "}
          <code>app/Services/TrackDraw.php</code> and inject it to call{" "}
          <code>$tracks-&gt;projects($cursor)</code>. For the{" "}
          <a href="/docs/events#events">TypeScript preview</a>, save backend.ts
          next to <a href={github + "/blob/main/examples/cms.mjs"}>cms.mjs</a>,{" "}
          enable <code>allowJs</code> and call <code>listProjects()</code>.
        </p>
        <Samples samples={{ Laravel: php, [preview]: ts, curl: curl(1) }} />
        <p>
          Read <code>data</code> and <code>pagination.next_cursor</code> in
          Laravel. The preview wrapper returns <code>projects</code> and{" "}
          <code>next</code>. See the{" "}
          <a href="/docs/rest-api#list">full REST response</a>.
        </p>
        <Step index={2} />
        <p>
          Check permission again for the selected project. Show the editor the
          exact preview and settings. Save their approval against the project
          ID, revision and content. Call <code>candidate</code> with that
          trusted selection. The examples check project details on both sides of
          the snapshot request. If anything changes, ask for a new review.
        </p>
        <p>
          Validate the snapshot and settings before saving. Keep the approved
          copy in private event storage. A live link can expose unfinished work.{" "}
          <a href="/docs/live-or-pinned">
            Compare live and pinned publishing →
          </a>
        </p>
        <Samples
          samples={{
            Laravel:
              "// After checking approval in your controller\n$data = $tracks->candidate('harbour', 8);",
            [preview]:
              '// After checking approval in your handler\nconst pinned = await candidate(draft, "harbour", 8);',
          }}
        />
        <Step index={3} />
        <p>
          At <code>/events/final/viewer</code>, check that the event is
          published and this visitor may see it. Resolve only its approved
          record with <code>readEvent</code>. Return just the viewer options
          with <code>Cache-Control: private, no-store</code>. The{" "}
          <a href="/integrations/race-event">React example</a> mounts the
          result. Anyone who receives track data can copy it.
        </p>
        <Step index={4} />
        <p>
          Leave the published pointer untouched on failure. Show a short message
          to the organiser. Log only status and a local request ID. Never
          forward upstream bodies or exceptions.
        </p>
        <Comparison
          headers={["Result", "Cause", "What to do"]}
          rows={failures}
        />
        <p>
          See <a href="/docs/rest-api#errors">REST errors</a> and the{" "}
          <a href={github + "/blob/main/docs/cms.md"}>CMS guide</a>.
        </p>
      </section>
      {event}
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
