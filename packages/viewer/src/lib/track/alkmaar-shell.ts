import * as THREE from "three";
import {
  perimeter,
  eave,
  roofFacet,
  roofSection,
  mixRoofPoint,
} from "@trackdraw/schema/geometry/alkmaar-shell";
import type { structure } from "./hall-structure";

export function alkmaarFloor() {
  const shape = new THREE.Shape(
    perimeter.map(([x, z]) => new THREE.Vector2(x, -z))
  );
  const geometry = new THREE.ShapeGeometry(shape);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / 120 + 0.5, position.getY(i) / 78 + 0.5);
  return geometry;
}

type Point = THREE.Vector3Tuple;
// A pitched central lantern and two fans of folded steel roof panels.
// Valleys sit between the ridges radiating from each column. The outer
// skirt ends at the same vertices as the walls and the floor.
export function roofPanels(
  { beam }: ReturnType<typeof structure>,
  full: boolean
) {
  const vertices: number[] = [],
    colors: number[] = [];
  // Store projected triangles once for the camera cutaway. Height varies
  // across a single bend, especially beneath the folds in the roof.
  const facets: Array<(x: number, z: number) => number | undefined> = [];
  function face(a: Point, b: Point, c: Point, color: number, outer = 0xdde1e6) {
    const { heightAt, vertices: outside } = roofFacet(a, b, c);
    facets.push(heightAt);
    const tint = new THREE.Color(color);
    for (const p of [...outside].reverse()) {
      vertices.push(...p);
      colors.push(tint.r, tint.g, tint.b);
    }
    const skin = new THREE.Color(outer);
    for (const [x, y, z] of outside) {
      vertices.push(x, y + 0.24, z);
      colors.push(skin.r, skin.g, skin.b);
    }
  }
  function quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    face(a, b, c, color, 0xbecdd5);
    face(a, c, d, color, 0xbecdd5);
  }
  for (const side of [-1, 1] as const) {
    const {
      at,
      lip,
      left,
      right,
      innerLeft,
      innerRight,
      l,
      r,
      ridge,
      innerTip,
      wing: wingPoints,
    } = roofSection(side);
    quad(left, right, r, l, 0xadb9cd);
    face(l, r, innerRight, 0x817e79, 0xdbdfe3);
    face(l, innerRight, innerLeft, 0x817e79, 0xe6e8ed);
    face(innerLeft, innerRight, lip(27), 0x554f50, 0x6799ba);
    face(innerLeft, lip(27), lip(-27), 0x595557, 0x6799ba);
    if (full)
      for (let z = 13; z < 32; z += 0.36) {
        const x = ridge - ((ridge - innerTip) * z) / 32;
        beam(0xa19995, at(-x, z), at(x, z), 0.075, 0.13);
      }
    for (const end of [-1, 1] as const) {
      const { peak, inner, outer, nose, corner, tip, shoulder, valley } =
        wingPoints(end);
      function wing(a: Point, v: Point, b: Point) {
        face(peak, a, v, 0x837d76, 0xf1f3f5);
        face(peak, v, b, 0x666163, 0xc0c7d1);
        beam(0x802d32, peak, a, 0.23, 0.47);
        beam(0x8e8883, peak, v, 0.18, 0.25);
        if (full)
          for (let j = 1; j < 24; j++) {
            const t = j / 24;
            beam(
              0xa19890,
              mixRoofPoint(peak, a, t),
              mixRoofPoint(peak, v, t),
              0.07,
              0.1
            );
            beam(
              0x928981,
              mixRoofPoint(peak, v, t),
              mixRoofPoint(peak, b, t),
              0.07,
              0.1
            );
          }
      }
      wing(inner, shoulder, outer);
      wing(outer, valley, nose);
      if (side === 1) beam(0x802d32, peak, nose, 0.23, 0.47);
      face(inner, lip(end * 27), shoulder, 0x635f5f, 0x6799ba);
      face(shoulder, lip(end * 27), corner, 0x575556, 0x6799ba);
      face(shoulder, corner, outer, 0x655e5a, 0x6799ba);
      face(outer, corner, valley, 0x554e4d, 0x6799ba);
      face(corner, tip, valley, 0x686361, 0x6799ba);
      face(valley, tip, nose, 0x595557, 0x6799ba);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,

      toneMapped: false,
    })
  );
  mesh.name = "Folded roof";
  return {
    mesh,
    heightAt(x: number, z: number) {
      for (const facet of facets) {
        const height = facet(x, z);
        if (height !== undefined) return height;
      }
      return eave;
    },
  };
}
