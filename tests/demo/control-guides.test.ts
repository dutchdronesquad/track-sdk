import { describe, expect, it, expectTypeOf } from "vitest";
import type {
  MountedTrack,
  TrackDrawViewerHandle,
  ViewerEvent,
} from "@trackdraw/viewer";
import {
  methods,
  mainEvents,
  temporaryEvents,
  methodId,
} from "../../demo/control-reference";
import { searchGuides } from "../../demo/guides";
import { controlOptions, controlsUrl } from "../../demo/control-examples";
import { readPlayground, quickStart } from "../../demo/portal-model";

describe("host control guides", () => {
  it("tracks the public API on both handles, including the step 2 transition", () => {
    type Commands<T> =
      | Exclude<keyof T, "camera" | "flight">
      | `camera.${keyof MountedTrack["camera"]}`
      | `flight.${keyof MountedTrack["flight"]}`;
    type Documented = (typeof methods)[number]["items"][number][0];
    expectTypeOf<Documented>().toEqualTypeOf<
      | "mountTrack"
      | "createTrackDrawViewer"
      | Commands<MountedTrack>
      | Commands<TrackDrawViewerHandle>
    >();
    expectTypeOf<
      keyof typeof mainEvents | keyof typeof temporaryEvents
    >().toEqualTypeOf<ViewerEvent>();
    for (const group of methods)
      for (const [name] of group.items) {
        expect(searchGuides(name + "()")[0].href).toBe(
          name === "getState"
            ? "/docs/events#state"
            : "/docs/methods#" + methodId(name)
        );
      }
  });
  it("opens Controls with the same track and hidden viewer buttons", () => {
    const url = new URL(controlsUrl, "https://portal.test");
    expect(url.searchParams.get("tab")).toBe("controls");
    expect(readPlayground(url.search)).toEqual({
      invalid: false,
      layout: quickStart.track,
      options: controlOptions,
    });
  });
});
