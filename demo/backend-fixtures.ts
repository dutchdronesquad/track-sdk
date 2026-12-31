import snapshot from "./race-event/apex-circuit.snapshot.json" with { type: "json" };
const project = {
  type: "project",
  id: "apex-circuit",
  title: snapshot.design.title,
  field: {
    width: snapshot.design.field.width,
    height: snapshot.design.field.height,
    unit: "m",
  },
  shape_count: snapshot.design.shapes.length,
  created_at: "2027-02-01T10:00:00.000Z",
  updated_at: snapshot.design.updatedAt,
};
const meta = { api_version: "v1" };
function wire(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(wire);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
        wire(v),
      ])
    );
  return value;
}
export const answers = [
  {
    data: {
      type: "api_identity",
      account: { id: "user_demo", name: "Race Director" },
      permissions: { tracks: ["read"] },
      expires_at: null,
      project_access: {
        mode: "selected",
        teamId: "club",
        projectIds: ["apex-circuit", "apex-finals"],
      },
    },
    meta,
  },
  {
    data: [project],
    pagination: { limit: 1, has_more: true, next_cursor: "page_two" },
    meta,
  },
  { data: { ...project, revision: 8 }, meta },
  {
    data: {
      type: "viewer_snapshot",
      source: { type: "project", id: project.id },
      title: project.title,
      updated_at: project.updated_at,
      ...(wire(snapshot) as object),
    },
    meta,
  },
];
export const paths = [
  "/me",
  "/projects",
  "/projects/apex-circuit",
  "/projects/apex-circuit/viewer-snapshot",
];
export function curl(index: number) {
  const args =
    index === 0 ? [] : ['--data-urlencode "team_id=$TRACKDRAW_TEAM_ID"'];
  if (index === 1)
    args.push(
      "--data-urlencode 'limit=1'",
      '${cursor:+--data-urlencode "cursor=$cursor"}'
    );
  return [
    "set -o pipefail",
    "printf 'Authorization: Bearer %s\\n' \"${TRACKDRAW_API_KEY:?}\" |",
    [
      "curl -q --header @- --fail --silent --show-error --max-time 10 --get",
      ...args,
      "'https://trackdraw.app/api/v1" + paths[index] + "'",
    ].join(" \\\n  "),
  ].join("\n");
}
