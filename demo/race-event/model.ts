import { validateViewerDesignSnapshot } from "@trackdraw/schema";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import apexCircuit from "./apex-circuit.snapshot.json";
import apexFinals from "./apex-finals.snapshot.json";
import club from "./club.snapshot.json";

function project(id: string, revision: number, data: unknown) {
  const snapshot = validateViewerDesignSnapshot(data);
  return { id, revision, title: snapshot.design.title!, snapshot };
}
export const projects = [
  project("apex-circuit", 8, apexCircuit),
  project("apex-finals", 12, apexFinals),
  project("club", 4, club),
];
export type Project = (typeof projects)[number];
export const rounds = ["Qualifying", "Final"] as const;
export type Round = (typeof rounds)[number];
export const scenes = {
  daylight: "Daylight",
  hall: "Hall",
  alkmaar: "Alkmaar",
  grid: "Grid",
};
export type Scene = keyof typeof scenes;
export type Copy = Project & { scene: Scene };
export const steps = [
  "Choose a track",
  "Publish it",
  "The track is edited",
  "A refresh fails",
  "Try again",
] as const;
type Stage = "choose" | "published" | "edited" | "failed" | "retried";
export const stages: Stage[] = [
  "choose",
  "published",
  "edited",
  "failed",
  "retried",
];
type Entry = { id: string; scene: Scene; stage: Stage; saved?: Copy };
type Request = { from: string; path: string; result: string; detail: string };
export type Race = {
  projects: Project[];
  entries: Record<Round, Entry>;
  requests: Request[];
  failNext?: boolean;
};
export const initialRace: Race = {
  projects,
  entries: {
    Qualifying: {
      id: "apex-circuit",
      scene: "daylight",
      stage: "published",
      saved: { ...projects[0], scene: "daylight" },
    },
    Final: { id: "apex-finals", scene: "daylight", stage: "choose" },
  },
  requests: [
    {
      from: "Laravel to TrackDraw",
      path: "GET /api/v1/projects",
      result: "200 OK",
      detail: "Three sample projects",
    },
  ],
};
export function draft(race: Race, round: Round) {
  return race.projects.find((p) => p.id === race.entries[round].id)!;
}
function edit(p: Project) {
  // Move the first gate and the corresponding Race Line point together.
  const snapshot = structuredClone(p.snapshot);
  const gate = snapshot.design.shapes.find((shape) => shape.kind === "gate")!;
  const original = projects.find((project) => project.id === p.id)!;
  // Alternate the two layouts on repeat runs so a gate never leaves the field.
  gate.x += (p.revision - original.revision) % 2 === 0 ? 2 : -2;
  for (const shape of snapshot.design.shapes)
    if (shape.kind === "polyline") shape.points[0].x = gate.x;
  snapshot.snapshotId = getViewerSnapshotId(snapshot);
  return {
    ...p,
    revision: p.revision + 1,
    snapshot: validateViewerDesignSnapshot(snapshot),
  };
}
export function eventProps(race: Race) {
  return {
    event: { name: "Lowland Open 2027" },
    tracks: rounds.flatMap((round) => {
      const copy = race.entries[round].saved;
      return copy
        ? [
            {
              round: round.toLowerCase(),
              title: copy.title,
              revision: copy.revision,
              url: "/events/lowland-open/tracks/" + round.toLowerCase(),
              options: { initialView: "3d", scene3D: copy.scene },
            },
          ]
        : [];
    }),
  };
}
type Action =
  | { type: "armFailure"; enabled: boolean }
  | { type: "choose"; id: string }
  | { type: "scene"; scene: Scene }
  | { type: "publish" | "edit" | "fail" | "retry" | "read" };
export function transition(race: Race, round: Round, action: Action): Race {
  const entry = race.entries[round];
  const current = draft(race, round);
  const path = "/api/v1/projects/prj_" + current.id;
  const api = "Laravel to TrackDraw";
  const log = (...requests: Request[]) =>
    [...requests, ...race.requests].slice(0, 8);
  function update(patch: Partial<Entry>) {
    return {
      ...race,
      entries: { ...race.entries, [round]: { ...entry, ...patch } },
    };
  }
  switch (action.type) {
    case "armFailure":
      return { ...race, failNext: action.enabled };
    case "choose":
      return update({ id: action.id, stage: "choose" });
    case "scene":
      return update({ scene: action.scene, stage: "choose" });
    case "edit": {
      if (
        !entry.saved ||
        (entry.stage !== "published" && entry.stage !== "retried")
      )
        return race;
      const revised = edit(current);
      return {
        ...update({ stage: "edited" }),
        projects: race.projects.map((p) => (p === current ? revised : p)),
      };
    }
    case "read": {
      const props = eventProps(race).tracks.find(
        (t) => t.round === round.toLowerCase()
      );
      return props
        ? {
            ...race,
            requests: log({
              from: "Browser to Laravel",
              path: "GET " + props.url,
              result: "200 OK",
              detail: "Revision " + props.revision + " from storage",
            }),
          }
        : race;
    }
    case "fail":
    case "retry":
    case "publish": {
      const expected =
        action.type === "publish"
          ? "choose"
          : action.type === "fail"
            ? "edited"
            : "failed";
      if (entry.stage !== expected) return race;
      if (action.type === "fail" || race.failNext) {
        return {
          ...update({ stage: "failed" }),
          failNext: false,
          requests: log({
            from: api,
            path: "GET " + path + "/viewer-snapshot",
            result: "Timed out after 10 s",
            detail: "Nothing was changed",
          }),
        };
      }
      const revision = "Revision " + current.revision;
      return {
        ...update({
          stage: action.type === "retry" ? "retried" : "published",
          saved: { ...current, scene: entry.scene },
        }),
        requests: log(
          {
            from: "Laravel to storage",
            path:
              "PUT event-tracks/lowland-open/" +
              round.toLowerCase() +
              "/" +
              current.snapshot.snapshotId +
              ".json",
            result: "Stored",
            detail: "Private disk, revision " + current.revision,
          },
          {
            from: api,
            path: "GET " + path + "/viewer-snapshot",
            result: "200 OK",
            detail: current.snapshot.schema,
          },
          { from: api, path: "GET " + path, result: "200 OK", detail: revision }
        ),
      };
    }
  }
}

// Deep links enter the same simulation as the publication steps.
export function raceForView(view: "Management" | "Backend" | "Frontend") {
  if (view === "Management") return initialRace;
  const published = transition(initialRace, "Final", { type: "publish" });
  const visited = transition(published, "Final", { type: "read" });
  if (view === "Frontend") return visited;
  return transition(transition(visited, "Final", { type: "edit" }), "Final", {
    type: "fail",
  });
}

// Measure the published race line between waypoints, before camera smoothing.
export function lapMetres(copy: Copy) {
  const line = copy.snapshot.design.shapes.find(
    (shape) => shape.kind === "polyline"
  );
  if (!line) return;
  const { points, closed } = line;
  let length = 0;
  for (let i = closed ? 0 : 1; i < points.length; i++) {
    const a = points[i],
      b = points[i === 0 ? points.length - 1 : i - 1];
    length += Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  }
  return Math.round(length);
}
