import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  getFrameGateLayout,
  normalizeFrameGateDimensions,
} from "../../packages/schema/src/geometry/frame-gate";
import { viewerShapeSchema } from "../../packages/schema/src/snapshot/schema";
import {
  getRequiredViewer,
  isViewerCompatible,
} from "../../packages/schema/src/snapshot/version";
import { createFrameGateGeometry } from "../../packages/viewer/src/viewer-3d/items/frame-gate-geometry";
import type { GateShape } from "../../packages/schema/src/shape-types";

const gate = (frameProfile: GateShape["frameProfile"]): GateShape => ({
  kind: "gate",
  id: "practice",
  x: 2,
  y: 3,
  rotation: 30,
  width: 0.6,
  height: 0.6,
  thick: 0.03,
  elevation: 0.4,
  frameProfile,
});

describe("closed frame geometry", () => {
  it("keeps a resized hoop circular despite conflicting imported height", () => {
    const layout = getFrameGateLayout({
      ...gate("hoop"),
      width: 0.8,
      height: 2,
    });
    expect(layout.height).toBe(0.8);
    expect(layout.centerY).toBeCloseTo(0.8);
    for (const point of layout.inner)
      expect(Math.hypot(point.x, point.y - layout.centerY)).toBeCloseTo(0.4);
    expect(layout.outerWidth).toBeCloseTo(0.86);
  });

  it("uses opposite inner flats for a regular hexagon, with horizontal top and bottom", () => {
    const layout = getFrameGateLayout(gate("hexagon"));
    expect(layout.inner).toHaveLength(6);
    const lengths = layout.inner.map((p, i) => {
      const q = layout.inner[(i + 1) % 6];
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      const distance =
        Math.abs(p.x * (q.y - layout.centerY) - q.x * (p.y - layout.centerY)) /
        length;
      expect(distance).toBeCloseTo(0.3);
      return length;
    });
    lengths.forEach((value) => expect(value).toBeCloseTo(lengths[0]));
    expect(layout.clearWidth).toBeCloseTo((0.6 * 2) / Math.sqrt(3));
    expect(
      Math.max(...layout.inner.map((p) => p.y)) -
        Math.min(...layout.inner.map((p) => p.y))
    ).toBeCloseTo(0.6);
    expect(layout.inner[1].y).toBeCloseTo(layout.inner[2].y);
  });

  it("lets rectangular openings keep independently measured width and height", () => {
    const d = normalizeFrameGateDimensions({
      ...gate("rectangle"),
      width: 0.5,
      height: 0.75,
    });
    expect(d.width).toBe(0.5);
    expect(d.height).toBe(0.75);
    expect(
      normalizeFrameGateDimensions({ ...gate("rectangle"), elevation: 0 })
        .elevation
    ).toBe(0.03);
  });

  it.each(["rectangle", "hoop", "hexagon"] as const)(
    "renders %s with a real hole and the same outside dimensions",
    (profile) => {
      const shape = gate(profile);
      const layout = getFrameGateLayout(shape);
      const geometry = createFrameGateGeometry(shape);
      geometry.computeBoundingBox();
      const bounds = geometry.boundingBox!;
      expect(bounds.min.y).toBeCloseTo(layout.bottomY);
      expect(bounds.max.y).toBeCloseTo(layout.topY);
      expect(bounds.max.x - bounds.min.x).toBeCloseTo(layout.outerWidth);
      expect(bounds.max.z - bounds.min.z).toBeCloseTo(layout.thick);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
      mesh.updateMatrixWorld();
      const ray = new THREE.Raycaster(
        new THREE.Vector3(0, layout.centerY, 1),
        new THREE.Vector3(0, 0, -1)
      );
      expect(ray.intersectObject(mesh)).toHaveLength(0);
      ray.ray.origin.set(0, layout.topY - layout.thick / 2, 1);
      expect(ray.intersectObject(mesh).length).toBeGreaterThan(0);
      geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  );

  it("preserves frame fields and requires explicit renderer support", () => {
    const parsed = viewerShapeSchema.parse(gate("hexagon"));
    expect(parsed).toMatchObject({
      frameProfile: "hexagon",
      elevation: 0.4,
      thick: 0.03,
    });
    const requirements = getRequiredViewer([parsed]);
    expect(requirements.capabilities).toContain("shape:gate:closed-frame");
    expect(
      isViewerCompatible(requirements, {
        rendererVersion: "1.0.6",
        capabilities: new Set(["shape:gate"]),
      })
    ).toBe(false);
    expect(
      isViewerCompatible(requirements, {
        rendererVersion: "1.0.6",
        capabilities: new Set(requirements.capabilities),
      })
    ).toBe(true);
    const legacy = { ...gate(undefined) };
    delete legacy.frameProfile;
    delete legacy.elevation;
    expect(viewerShapeSchema.parse(legacy)).toEqual(legacy);
    expect(getRequiredViewer([legacy]).capabilities).toEqual(["shape:gate"]);
  });
});
