import { createTrackDrawClient } from "@trackdraw/viewer/server";
import { parsePresentation } from "@trackdraw/schema/presentation";
import { prepareEvent } from "./cms.mjs";

export function connect() {
  return createTrackDrawClient({
    apiKey: process.env.TRACKDRAW_API_KEY!,
    teamId: process.env.TRACKDRAW_TEAM_ID,
  });
}

export async function listProjects(cursor?: string) {
  const page = await connect().projects.list({ limit: 25, cursor });
  return {
    projects: page.projects,
    next: page.hasMore ? page.nextCursor : null,
  };
}

export async function candidate(
  draft: unknown,
  approvedId: string,
  approvedRevision: number
) {
  const record = parsePresentation(draft);
  if (
    record.source.type !== "project" ||
    record.source.projectId !== approvedId
  )
    throw new Error("Review the selected project");

  const client = connect();
  async function check() {
    const project = await client.projects.get(approvedId);
    if (project.id !== approvedId || project.revision !== approvedRevision)
      throw new Error("Review the new revision");
  }
  await check();
  const pinned = await prepareEvent(client, record);
  await check();
  return pinned;
}
