import { describe, expect, it } from "vitest";
import {
  getTunnelLayout,
  getTunnelOpenings,
  normalizeTunnelDimensions,
} from "../../packages/schema/src/geometry/tunnel";
import { viewerShapeSchema } from "../../packages/schema/src/snapshot/schema";
import {
  getRequiredViewer,
  isViewerCompatible,
} from "../../packages/schema/src/snapshot/version";
import { getShapeLocalBounds } from "../../packages/viewer/src/components/canvas/renderers/shape-bounds";
import { createTunnelGeometry } from "../../packages/viewer/src/viewer-3d/items/tunnel-geometry";
import { getTunnelSizeLabel } from "../../packages/viewer/src/lib/track/tunnel-label";
import { RENDERER_CAPABILITIES } from "../../packages/viewer/src/snapshot/version";
import type { TunnelShape } from "../../packages/schema/src/shape-types";

const tunnel = (overrides: Partial<TunnelShape> = {}): TunnelShape => ({
  kind: "tunnel",
  id: "tunnel",
  x: 3,
  y: 2,
  rotation: 0,
  width: 0.6,
  height: 0.6,
  length: 1,
  ...overrides,
});

describe("tunnel geometry", () => {
  it("keeps the three dimensions independent", () => {
    const layout = getTunnelLayout(tunnel({ width: 0.8, height: 0.5 }));
    expect(layout).toMatchObject({
      profile: "rectangle",
      width: 0.8,
      height: 0.5,
      length: 1,
      thick: 0.02,
    });
    expect(layout.outerWidth).toBeCloseTo(0.84);
    expect(layout.topY).toBeCloseTo(0.54);
    expect(layout.centerY).toBeCloseTo(0.27);
    expect(Math.min(...layout.outer.map((point) => point.y))).toBeCloseTo(0);
  });

  it("falls back to the starting size for invalid imported values", () => {
    expect(
      normalizeTunnelDimensions({
        width: Number.NaN,
        height: -1,
        length: Number.POSITIVE_INFINITY,
      })
    ).toEqual({
      profile: "rectangle",
      width: 0.6,
      height: 0.1,
      length: 1,
      thick: 0.02,
    });
  });

  it("keeps round and hexagonal tunnels regular", () => {
    const round = getTunnelLayout(tunnel({ profile: "round", height: 2 }));
    expect(round.height).toBe(0.6);
    for (const point of round.inner)
      expect(Math.hypot(point.x, point.y - round.centerY)).toBeCloseTo(0.3);
    const hexagon = getTunnelLayout(tunnel({ profile: "hexagon" }));
    const flats = hexagon.inner.map((point) => point.y);
    expect(Math.max(...flats) - Math.min(...flats)).toBeCloseTo(0.6);
    expect(Math.min(...hexagon.outer.map((point) => point.y))).toBeCloseTo(0);
  });

  it("moves both opening planes with rotation and length", () => {
    expect(getTunnelOpenings(tunnel())).toMatchObject({
      entry: { x: 3, y: 2.5 },
      exit: { x: 3, y: 1.5 },
      headingDeg: 270,
    });
    const turned = getTunnelOpenings(tunnel({ rotation: 90, length: 2 }));
    expect(turned.entry).toEqual({ x: 2, y: 2 });
    expect(turned.exit).toEqual({ x: 4, y: 2 });
    expect(turned.headingDeg).toBe(0);
  });

  it("swaps entry and exit when turned half way", () => {
    const forward = getTunnelOpenings(tunnel());
    const reverse = getTunnelOpenings(tunnel({ rotation: 180 }));
    expect(reverse.entry).toEqual(forward.exit);
    expect(reverse.exit).toEqual(forward.entry);
  });

  it("matches the 2D footprint and 3D walls to the dimensions", () => {
    const shape = tunnel({ width: 0.6, length: 1.2, thick: 0.05 });
    expect(getShapeLocalBounds(shape, 100)).toEqual({
      x: -35,
      y: -60,
      width: 70,
      height: 120,
    });
    const geometry = createTunnelGeometry(shape);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.max.x - box.min.x).toBeCloseTo(0.7);
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeCloseTo(0.7);
    expect(box.min.z).toBeCloseTo(-0.6);
    expect(box.max.z).toBeCloseTo(0.6);
    geometry.dispose();
  });

  it("labels the opening and travel length", () => {
    expect(getTunnelSizeLabel(tunnel())).toBe("0.6 m × 0.6 m · 1 m");
    expect(getTunnelSizeLabel(tunnel({ profile: "round" }))).toBe(
      "Ø 0.6 m · 1 m"
    );
    expect(getTunnelSizeLabel(tunnel({ profile: "hexagon" }))).toBe(
      "0.6 m flats · 1 m"
    );
    expect(getTunnelSizeLabel(tunnel(), "imperial")).toBe(
      "1.97 ft × 1.97 ft · 3.28 ft"
    );
  });
});

describe("tunnel snapshot contract", () => {
  it("round-trips the dimensions and requires tunnel support", () => {
    const parsed = viewerShapeSchema.parse(
      tunnel({ profile: "hexagon", thick: 0.03 })
    );
    expect(parsed).toMatchObject({
      kind: "tunnel",
      profile: "hexagon",
      width: 0.6,
      height: 0.6,
      length: 1,
      thick: 0.03,
    });
    const required = getRequiredViewer([parsed]);
    expect(required.capabilities).toContain("shape:tunnel");
    expect(
      isViewerCompatible(required, {
        rendererVersion: "1.1.0",
        capabilities: new Set(RENDERER_CAPABILITIES),
      })
    ).toBe(true);
    expect(
      isViewerCompatible(required, {
        rendererVersion: "1.1.0",
        capabilities: new Set(["shape:gate"]),
      })
    ).toBe(false);
  });

  it("rejects an unknown profile", () => {
    expect(
      viewerShapeSchema.safeParse({ ...tunnel(), profile: "oval" }).success
    ).toBe(false);
  });

  it("rejects a tunnel without a length", () => {
    const { length: _length, ...withoutLength } = tunnel();
    expect(viewerShapeSchema.safeParse(withoutLength).success).toBe(false);
  });
});
