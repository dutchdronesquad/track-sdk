// Server module. The CMS checks the editor, event and selected project before
// invoking these functions. This example leaves storage and auth to the host.
import { parsePresentation } from "@trackdraw/schema/presentation";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import { resolvePresentation } from "@trackdraw/viewer/server";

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
