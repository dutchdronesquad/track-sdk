import { expect, it } from "vitest";
import * as THREE from "three";
import { createFpvFlightPath } from "../../packages/viewer/src/lib/track/fpv-camera";
import {
  DEFAULT_FPV_SETTINGS,
  advanceFpvProgress,
  normalizeFpvSettings,
} from "../../packages/viewer/src/lib/track/fpv-settings";

it("keeps a deterministic continuous orientation through a vertical powerloop", () => {
  const points = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return { x: 10 + Math.sin(a) * 5, y: 10, z: 6 - Math.cos(a) * 5 };
  });
  const path = createFpvFlightPath({
    id: "loop",
    kind: "polyline",
    x: 0,
    y: 0,
    rotation: 0,
    points,
    closed: true,
  });
  expect(path).not.toBeNull();
  let previous: THREE.Quaternion | null = null;
  for (let i = 0; i <= 500; i++) {
    const pose = path!.poseAt(i / 500, 0, 0, {
      ...DEFAULT_FPV_SETTINGS,
      uptilt: 25,
      bankingEnabled: false,
    });
    const camera = new THREE.PerspectiveCamera();
    camera.position.copy(pose.position);
    camera.up.copy(pose.up);
    camera.lookAt(pose.lookTarget);
    expect(camera.quaternion.toArray().every(Number.isFinite)).toBe(true);
    expect(pose.up.length()).toBeCloseTo(1);
    if (previous) expect(previous.angleTo(camera.quaternion)).toBeLessThan(0.3);
    previous = camera.quaternion.clone();
  }
  expect(path!.sampleUp(0).distanceTo(path!.sampleUp(1))).toBeLessThan(1e-6);
});

it("rejects a stationary route and shares exact endpoint sampling", () => {
  expect(
    createFpvFlightPath({
      id: "zero",
      kind: "polyline",
      x: 0,
      y: 0,
      rotation: 0,
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
      ],
    })
  ).toBeNull();
});
it("keeps a closed route level before a descending final turn", () => {
  const path = createFpvFlightPath({
    id: "closed-descent",
    kind: "polyline",
    closed: true,
    x: 0,
    y: 0,
    rotation: 0,
    points: [
      { x: 0, y: 0, z: 1 },
      { x: 20, y: 0, z: 1 },
      { x: 40, y: 0, z: 1 },
      { x: 50, y: 10, z: 1 },
      { x: 40, y: 20, z: 1 },
      { x: 0, y: 20, z: 8 },
      { x: -3, y: 4, z: 6 },
      { x: -2, y: 1, z: 3 },
    ],
  })!;
  expect(path.sampleUp(0.2).y).toBeGreaterThan(0.999);
  expect(path.sampleUp(0.99999).angleTo(path.sampleUp(0))).toBeLessThan(0.01);
});

it("tracks a compact powerloop on a long route through a full revolution", () => {
  const arc = Array.from({ length: 17 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    return { x: 80 + 3 * Math.sin(angle), y: 10, z: 4 - 3 * Math.cos(angle) };
  });
  const path = createFpvFlightPath({
    id: "long",
    kind: "polyline",
    x: 0,
    y: 0,
    rotation: 0,
    points: [
      { x: 0, y: 10, z: 1 },
      { x: 74, y: 10, z: 1 },
      ...arc,
      { x: 86, y: 10, z: 1 },
      { x: 160, y: 10, z: 1 },
    ],
  })!;
  const poseAt = (t: number) => path.poseAt(t, 0, 1 / 60, DEFAULT_FPV_SETTINGS);
  const top = poseAt(0.5);
  expect(top.up.y).toBeLessThan(-0.99);
  expect(top.position.y).toBeLessThan(path.samplePoint(0.5).y);
  expect(top.lookTarget.x - top.position.x).toBeLessThan(-0.99);
  let previous = poseAt(0.4).up;
  let rotation = 0;
  for (let i = 401; i <= 600; i++) {
    const { up } = poseAt(i / 1000);
    expect(up.dot(previous)).toBeGreaterThan(0.98);
    rotation += Math.atan2(
      previous.x * up.y - previous.y * up.x,
      previous.dot(up)
    );
    previous = up;
  }
  expect(rotation).toBeCloseTo(2 * Math.PI, 1);
  expect(previous.y).toBeGreaterThan(0.99);
});

it("follows a vertical dive all the way to an open endpoint", () => {
  const path = createFpvFlightPath({
    id: "dive",
    kind: "polyline",
    x: 0,
    y: 0,
    rotation: 0,
    points: [
      { x: 0, y: 2, z: 14 },
      { x: 10, y: 2, z: 14 },
      { x: 13, y: 2, z: 11 },
      { x: 13, y: 2, z: 6 },
      { x: 13, y: 2, z: 1 },
    ],
  })!;
  const end = path.poseAt(1, 0, 1 / 60, DEFAULT_FPV_SETTINGS);
  expect(end.lookTarget.y - end.position.y).toBeLessThan(-0.99);
  expect(end.position.y).toBeGreaterThan(path.samplePoint(1).y);
  expect(
    end.up.dot(path.poseAt(0.999, 0, 1 / 60, DEFAULT_FPV_SETTINGS).up)
  ).toBeGreaterThan(0.999);
});

it("takes off once or repeats the sampled lap without retracing the approach", () => {
  const line = {
    id: "lap",
    kind: "polyline" as const,
    x: 0,
    y: 0,
    rotation: 0,
    closed: true,
    smooth: false,
    leadIn: [
      { x: 0, y: 0, z: 0 },
      { x: 8, y: 4, z: 1 },
    ],
    points: [
      { x: 8, y: 4, z: 1 },
      { x: 18, y: 4, z: 1 },
      { x: 18, y: 12, z: 2 },
      { x: 8, y: 12, z: 1 },
      { x: 8, y: 4, z: 1 },
    ],
  };
  const single = createFpvFlightPath(line)!;
  const loop = createFpvFlightPath(line, true)!;
  expect(single.poseAt(0, 0, 0, DEFAULT_FPV_SETTINGS).position.y).toBeCloseTo(
    0.16
  );
  expect(single.samplePoint(1).distanceTo(loop.samplePoint(0))).toBeLessThan(
    1e-6
  );
  expect(single.playbackLength).toBeGreaterThan(loop.playbackLength);
  expect(loop.samplePoint(0).toArray()).toEqual([8, 1.6, 4]);
  expect(loop.samplePoint(1).toArray()).toEqual(loop.samplePoint(0).toArray());
  expect(loop.samplePoint(0.999).distanceTo(loop.samplePoint(0))).toBeCloseTo(
    loop.length * 0.001,
    2
  );
  expect(
    loop
      .poseAt(0.99999, 0, 0, DEFAULT_FPV_SETTINGS)
      .up.dot(loop.poseAt(0, 0, 0, DEFAULT_FPV_SETTINGS).up)
  ).toBeGreaterThan(0.999);
});
it("clamps camera inputs and wraps only repeating laps", () => {
  expect(
    normalizeFpvSettings({ fov: 500, speedMps: -3, uptilt: NaN })
  ).toMatchObject({ fov: 120, speedMps: 1, uptilt: 0 });
  expect(advanceFpvProgress(0.99, 0.1, 10, 5, true)).toBeCloseTo(0.04);
  expect(advanceFpvProgress(0.99, 0.1, 10, 5, false)).toBe(1);
});
