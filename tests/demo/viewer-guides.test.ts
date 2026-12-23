import { describe, expect, it, expectTypeOf } from "vitest";
import type { MountTrackOptions, ViewerFlyThrough } from "@trackdraw/viewer";
import { presentationOptionsSchema } from "@trackdraw/schema/presentation";
import { searchGuides } from "../../demo/guides";
import {
  settings,
  hostOnly,
  previewOnly,
  settingId,
} from "../../demo/viewer-settings";

describe("viewer reference", () => {
  it("covers every mount and flight option and distinguishes saved settings", () => {
    type Name = (typeof settings)[number]["items"][number][0];
    expectTypeOf<Name>().toEqualTypeOf<
      keyof MountTrackOptions | `flyThrough.${keyof ViewerFlyThrough}`
    >();
    const saved = new Set<string>();
    for (const { items } of settings)
      for (const [name] of items) {
        if (!hostOnly.has(name)) saved.add(name.split(".")[0]);
        expect(searchGuides(name)[0].href).toBe(
          "/docs/configuration#" + settingId(name)
        );
        expect(previewOnly(name)).toBe(
          ["showCameraControls", "autoRotate", "flyThrough"].includes(
            name.split(".")[0]
          )
        );
      }
    expect(saved).toEqual(
      new Set(Object.keys(presentationOptionsSchema.shape))
    );
  });
});
