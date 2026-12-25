# Connecting an event CMS

Use the server entry in Node.js or Cloudflare Workers with Fetch, AbortController and Web Streams. The browser only needs the viewer. Install matching versions of `@trackdraw/schema` and `@trackdraw/viewer`. These entry points follow the development branch.

The developer site covers [backend setup](https://developers.trackdraw.app/docs/backend), [live and pinned publishing](https://developers.trackdraw.app/docs/live-or-pinned) and [REST requests](https://developers.trackdraw.app/docs/rest-api). See the [Laravel service](../examples/TrackDraw.php) and [TypeScript preview](../examples/backend.ts) for revision checks around the snapshot read.

## Choose a project

Create a key with track read permission. Keep the key and team selection in trusted server configuration. Check CMS permissions before listing, previewing, saving or serving tracks. A TrackDraw key can cover more projects than a particular CMS editor may access.

```ts
import { createTrackDrawClient } from "@trackdraw/viewer/server";

const client = createTrackDrawClient({
  apiKey: process.env.TRACKDRAW_API_KEY!,
  teamId: process.env.TRACKDRAW_TEAM_ID, // omit for personal keys
});

const page = await client.projects.list({ limit: 25 });
if (page.hasMore && page.nextCursor) {
  const next = await client.projects.list({
    limit: 25,
    cursor: page.nextCursor,
  });
}
const project = await client.projects.get(selectedProjectId);
const snapshot = await client.projects.viewerSnapshot(project.id);
```

The methods call GET on the v1 project list, project details and viewer-snapshot routes at https://trackdraw.app. List results include `projects`, `limit`, `hasMore` and `nextCursor`. Details also include the project revision. The viewer snapshot contains the current saved design, which can include unpublished edits.

All three methods accept an optional AbortSignal in the options object. The client rejects redirects, requests no caching, bounds the response and times out after 10 seconds by default. Configure `timeoutMs` or supply a trusted Fetch implementation when constructing the client. A caller abort propagates the signal reason. Handle `TrackDrawApiError.code` for http, network, timeout, too_large or invalid_response. HTTP errors expose status and an optional numeric retryAfterSeconds. Handle access loss and rate limits explicitly.

### Plain REST

From another backend language, send `Authorization: Bearer <server-key>` and `Accept: application/json` to the following routes on `https://trackdraw.app`. For a team key include the matching `team_id` query parameter on every request.

- `GET /api/v1/projects?limit=25` lists projects in `data`. Pass `pagination.next_cursor` as `cursor` while `pagination.has_more` is true.
- `GET /api/v1/projects/{id}` returns the saved revision in `data.revision`.
- `GET /api/v1/projects/{id}/viewer-snapshot` returns the API snapshot in `data`. The [PHP example](../examples/TrackDraw.php) checks the source and revision. Its result is private input for conversion and validation before publication. On HTTP 429 respect `Retry-After` before retrying.

## Store the presentation

Validate a CMS record on write and again on read. Store the returned object alongside your event. The configuration version is independent of the track design version.

```ts
import { parsePresentation } from "@trackdraw/schema/presentation";

const record = parsePresentation({
  version: 1,
  source: { type: "project", projectId: project.id },
  options: {
    view: "3d",
    scene: "alkmaar",
    controls: "auto",
    layers: { curtain: false },
    flight: { speed: 7, loop: true },
  },
});
```

Options follow the viewer names. Omit a setting to use its viewer default. The schema accepts presentation, initial view, scene, theme, units, camera position and target, rotation, toolbar and layer flags, and framed fly-through settings. Use `presentationSchema.safeParse` for field-level form errors. Unknown keys, unsupported versions, URLs as sources, credentials and transient state are rejected. Do not log raw form input.

Keep the versioned record and its source on the server. For a reusable style without a project reference, validate just the options with `presentationOptionsSchema.parse(input)`. Pass the resolved snapshot and options to `mountTrack`. Omitted fields use viewer defaults. Apply trusted host overrides last, then let the visitor change the view.

## Decide when edits become visible

The [server example](../examples/cms.mjs) implements both policies. It accepts a validated project selection after the CMS checks authorization.

- A pinned event uses `prepareEvent(client, record)`. Show its preview and save the exact returned record and snapshot together on approval. Store the snapshot in event-scoped storage keyed by snapshotId. Reads verify the stored content and require no TrackDraw request. A pin freezes JSON only. Use a viewer archive when textures must also be frozen or available offline. The CMS owns retention and revocation of any copies.
- A linked event uses `prepareEvent(client, record, { pin: false })`. Each resolution loads the current project. Use this only when edits may become visible immediately. An inaccessible project fails closed. Never accept a visitor-supplied project ID or silently substitute a cached copy.

### Preview and refresh an event

The example keeps one event in memory. In production, store the project selection, record and snapshot together in an event-scoped database transaction. Check editor access to the selected project again on refresh. Keep the approval callback server-side and bind it to the reviewed candidate.

```js
import { createEventPage } from "./examples/cms.mjs";

const event = createEventPage(client);
const { projects } = await event.list({ limit: 25 });
const selected = await chooseAuthorizedProject(projects);
const candidate = await event.preview({
  version: 1,
  source: { type: "project", projectId: selected.id },
  options: { view: "3d", controls: "auto" },
});
if (await editorApproves(candidate.preview)) candidate.approve();

// Later, a refresh prepares a new preview while the approved copy stays live.
const next = await event.refresh();
if (await editorApproves(next.preview)) next.approve();
```

Return `event.serve(request.signal)` from the authorized event route. A failed refresh leaves the previous copy intact, including when the original project is deleted. For a live event, pass `{ pin: false }` as the second argument to `event.preview`. If the project disappears or access is denied, visitors get a generic 404. Other errors propagate to the host for handling.

## Render an authorized event

Read the record from your CMS after checking the event's visibility. Pass only resolved viewer options to the frontend. The snapshot contains track geometry, so restrict the response to the intended audience. An API read grant alone does not grant permission to publish.

```ts
import { resolvePresentation } from "@trackdraw/viewer/server";

const options = await resolvePresentation(savedRecord, {
  project: client.projects.viewerSnapshot,
  snapshot: (id) => eventStorage.loadSnapshot(id),
});
return Response.json(options, { headers: { "Cache-Control": "no-store" } });
```

The frontend requests that event endpoint on its own website.

```ts
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

const response = await fetch("/events/final/viewer");
if (!response.ok) throw new Error("Track unavailable");
const viewer = await mountTrack("#track", await response.json());
```
