// Server module. The CMS checks the editor, event and selected project before
// invoking these functions. This example leaves storage and auth to the host.
import { parsePresentation } from "@trackdraw/schema/presentation";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import {
  resolvePresentation,
  TrackDrawApiError,
} from "@trackdraw/viewer/server";

export async function prepareEvent(client, draft, { pin = true, signal } = {}) {
  const record = parsePresentation(draft);
  if (record.source.type !== "project")
    throw new Error("Select a project to preview.");
  const preview = await resolvePresentation(record, {
    project: (id) => client.projects.viewerSnapshot(id, { signal }),
  });
  if (!pin) return { record, preview };
  // Freeze exactly the validated public content the editor approved.
  const snapshotId = getViewerSnapshotId(preview.source);
  const snapshot = { ...preview.source, snapshotId };
  return {
    record: parsePresentation({
      ...record,
      source: { type: "snapshot", snapshotId },
    }),
    snapshot,
    preview: { ...preview, source: snapshot },
  };
}

// Pass a stored, authorized event record here. Only return the resolved
// options to the browser. Restrict snapshot lookup to this event's storage.
export function readEvent(record, { client, loadSnapshot, signal }) {
  return resolvePresentation(record, {
    snapshot: loadSnapshot,
    project: client
      ? (id) => client.projects.viewerSnapshot(id, { signal })
      : undefined,
  });
}

// One event per instance. Replace the in-memory JSON with a transactional
// event record in a real CMS. Only serve() belongs on the visitor route.
export function createEventPage(client) {
  let published;
  const read = () => published && JSON.parse(published);

  async function preview(draft, options) {
    const previous = published;
    const project = parsePresentation(draft);
    const { record, snapshot, preview } = await prepareEvent(
      client,
      project,
      options
    );
    // Keep the original project selection private for the next refresh.
    // Freeze the candidate before showing the preview to the editor.
    const candidate = JSON.stringify({ project, record, snapshot });
    return {
      preview,
      approve() {
        if (previous !== published)
          throw new Error("Review the current event first.");
        published = candidate;
      },
    };
  }

  return {
    list: (options) => client.projects.list(options),
    preview,
    refresh({ signal } = {}) {
      const current = read();
      if (!current) throw new Error("Select a project first.");
      return preview(current.project, {
        pin: current.record.source.type === "snapshot",
        signal,
      });
    },
    async serve(signal) {
      const current = read();
      const headers = { "Cache-Control": "no-store" };
      const unavailable = () =>
        new Response("Track unavailable", { status: 404, headers });
      if (!current) return unavailable();
      try {
        const options = await readEvent(current.record, {
          client,
          signal,
          loadSnapshot: async () => current.snapshot,
        });
        return Response.json(options, { headers });
      } catch (error) {
        if (
          error instanceof TrackDrawApiError &&
          [403, 404].includes(error.status)
        )
          return unavailable();
        throw error;
      }
    },
  };
}
