import { describe, expect, it } from "vitest";
import { getFrameGateSizeLabel } from "../../packages/viewer/src/lib/track/frame-gate-label";
import type { GateShape } from "../../packages/schema/src/shape-types";

const gate = (overrides: Partial<GateShape>): GateShape => ({
  kind: "gate",
  id: "practice",
  x: 0,
  y: 0,
  rotation: 0,
  width: 0.5,
  height: 0.5,
  thick: 0.03,
  ...overrides,
});

describe("closed frame size label", () => {
  it("labels each profile by its clear opening", () => {
    expect(
      getFrameGateSizeLabel(gate({ frameProfile: "rectangle", height: 0.4 }))
    ).toEqual({ profile: "rectangle", text: "0.5 m × 0.4 m" });
    expect(getFrameGateSizeLabel(gate({ frameProfile: "hoop" }))).toEqual({
      profile: "hoop",
      text: "Ø 0.5 m",
    });
    expect(
      getFrameGateSizeLabel(gate({ frameProfile: "hexagon", width: 0.6 }))
    ).toEqual({ profile: "hexagon", text: "0.6 m flats" });
  });

  it("ignores a conflicting height on round and hexagonal frames", () => {
    expect(
      getFrameGateSizeLabel(gate({ frameProfile: "hoop", height: 2 }))?.text
    ).toBe("Ø 0.5 m");
  });

  it("uses the requested unit system", () => {
    expect(
      getFrameGateSizeLabel(
        gate({ frameProfile: "hexagon", width: 0.6 }),
        "imperial"
      )?.text
    ).toBe("1.97 ft flats");
  });

  it("leaves open gates without a label", () => {
    expect(getFrameGateSizeLabel(gate({}))).toBeNull();
  });
});
