import { describe, expect, it } from "vitest";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import {
  draft,
  eventProps,
  initialRace,
  lapMetres,
  raceForView,
  projects,
  transition,
} from "../../demo/race-event/model";

describe("Lowland Open publication", () => {
  it("uses the last published final for both direct links", () => {
    const backend = raceForView("Backend");
    const frontend = raceForView("Frontend");
    expect(eventProps(backend)).toEqual(eventProps(frontend));
    expect(backend.entries.Final.stage).toBe("failed");
    expect(lapMetres(frontend.entries.Final.saved!)).toBe(119);
  });
  it("consumes a forced timeout once and keeps an unpublished final private", () => {
    const armed = transition(initialRace, "Final", {
      type: "armFailure",
      enabled: true,
    });
    const failed = transition(armed, "Final", { type: "publish" });
    expect(failed.failNext).toBe(false);
    expect(eventProps(failed)).toEqual(eventProps(initialRace));
    expect(
      transition(failed, "Final", { type: "retry" }).entries.Final.saved
        ?.revision
    ).toBe(12);
  });
  it.each(projects)(
    "preserves the published $title through a timeout and replaces only the final on retry",
    (project) => {
      const chosen = transition(initialRace, "Final", {
        type: "choose",
        id: project.id,
      });
      expect(eventProps(chosen).tracks).toHaveLength(1);
      const published = transition(chosen, "Final", { type: "publish" });
      const edited = transition(published, "Final", { type: "edit" });
      const revised = draft(edited, "Final");
      expect(revised.snapshot.snapshotId).toBe(
        getViewerSnapshotId(revised.snapshot)
      );
      expect(revised.snapshot.design.shapes).not.toEqual(
        project.snapshot.design.shapes
      );
      const failed = transition(edited, "Final", { type: "fail" });
      expect(failed.requests[0].result).toContain("Timed out");
      expect(failed.entries.Final.saved?.snapshot).toBe(project.snapshot);
      expect(eventProps(failed)).toEqual(eventProps(published));
      const read = transition(failed, "Final", { type: "read" });
      expect(read.entries.Final.stage).toBe("failed");
      expect(read.requests[0].detail).toContain("Revision " + project.revision);
      const retried = transition(read, "Final", { type: "retry" });
      expect(retried.entries.Final.saved?.snapshot).toBe(revised.snapshot);
      expect(retried.entries.Qualifying).toBe(initialRace.entries.Qualifying);
      expect(eventProps(retried).tracks[1]).toEqual({
        round: "final",
        title: project.title,
        revision: project.revision + 1,
        url: "/events/lowland-open/tracks/final",
        options: { initialView: "3d", scene3D: "daylight" },
      });
    }
  );
  it("keeps scene changes and project selection private until published", () => {
    const published = transition(initialRace, "Final", { type: "publish" });
    const changed = transition(
      transition(published, "Final", { type: "scene", scene: "hall" }),
      "Final",
      { type: "choose", id: "club" }
    );
    expect(eventProps(changed)).toEqual(eventProps(published));
    expect(transition(changed, "Final", { type: "retry" })).toBe(changed);
    expect(
      eventProps(transition(changed, "Final", { type: "publish" })).tracks[1]
        .options.scene3D
    ).toBe("hall");
  });
});
