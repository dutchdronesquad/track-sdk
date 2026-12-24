import { getScenePlacement } from "../../packages/viewer/src/viewer-3d/scene-placement";
import { snapshotFixture } from "../helpers/snapshot";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  fitPresentationCamera,
  getPresentationBounds,
  PRESENTATION_DIRECTION,
} from "../../packages/viewer/src/viewer-3d/presentation-camera";

describe("canonical presentation overview", () => {
  for (const [width, height, depth] of [
    [2, 3, 2],
    [300, 18, 200],
    [200, 12, 4],
    [4, 12, 200],
  ]) {
    for (const aspect of [0.5, 1, 2.5]) {
      it(`fits ${width}×${height}×${depth} at aspect ${aspect} and resets deterministically`, () => {
        const bounds = new THREE.Box3(
          new THREE.Vector3(-12, -0.1, -8),
          new THREE.Vector3(width, height, depth)
        );
        const camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 500);
        const target = fitPresentationCamera(camera, bounds);
        const initial = camera.position.clone();
        expect(
          camera.position
            .clone()
            .sub(target)
            .normalize()
            .distanceTo(PRESENTATION_DIRECTION)
        ).toBeLessThan(1e-10);
        for (const x of [bounds.min.x, bounds.max.x])
          for (const y of [bounds.min.y, bounds.max.y])
            for (const z of [bounds.min.z, bounds.max.z]) {
              const projected = new THREE.Vector3(x, y, z).project(camera);
              expect(Math.abs(projected.x)).toBeLessThanOrEqual(
                1 / 1.15 + 1e-8
              );
              expect(Math.abs(projected.y)).toBeLessThanOrEqual(
                1 / 1.15 + 1e-8
              );
              expect(Math.abs(projected.z)).toBeLessThan(1);
            }
        camera.position.set(500, 60, -100);
        camera.lookAt(0, 0, 0);
        fitPresentationCamera(camera, bounds);
        expect(camera.position.distanceTo(initial)).toBeLessThan(1e-10);
      });
    }
  }
});

it("fits physical floor and rotated obstacles while excluding shader-only grid bounds", () => {
  const scene = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(60, 40));
  grid.userData.presentationIgnoreBounds = true;
  scene.add(grid);
  const obstacle = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 1));
  obstacle.position.set(30, 2, 20);
  obstacle.rotation.y = Math.PI / 4;
  scene.add(obstacle);
  const bounds = getPresentationBounds(scene);
  expect(bounds.max.y).toBe(4);
  expect(bounds.min.y).toBeCloseTo(0);
  expect(bounds.max.x).toBeGreaterThan(30);
  expect(bounds.max.z).toBeGreaterThan(20);
});

describe("framed course overview", () => {
  for (const scene of ["grid", "daylight", "hall", "alkmaar"] as const) {
    it.each([
      [320, 240],
      [640, 360],
      [1920, 1080],
    ])(
      `fits the field, obstacle and Race Line in ${scene} at %i × %i`,
      (width, height) => {
        const { design } = snapshotFixture();
        const { field, offset } = getScenePlacement(design, scene);
        const course = new THREE.Group();
        course.position.set(...offset);
        const obstacle = new THREE.Mesh(new THREE.BoxGeometry(2, 6, 2));
        obstacle.position.set(1, 3, 1);
        const end = new THREE.Vector3(
          design.field.width + 1,
          8,
          design.field.height
        );
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([obstacle.position, end])
        );
        course.add(obstacle, line);
        const bounds = getPresentationBounds(course, field);
        const camera = new THREE.PerspectiveCamera(46, width / height);
        fitPresentationCamera(camera, bounds);
        for (const point of [
          new THREE.Vector3(),
          new THREE.Vector3(field.width, 0, field.height),
          new THREE.Vector3(0, 0, field.height),
          new THREE.Vector3(field.width, 0, 0),
          end.add(course.position),
          obstacle.position.clone().add(course.position),
        ]) {
          expect(bounds.containsPoint(point)).toBe(true);
          const p = point.project(camera);
          expect(
            Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))
          ).toBeLessThan(1);
        }
      }
    );
  }
});
