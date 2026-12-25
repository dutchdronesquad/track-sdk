import assert from "node:assert/strict";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const studio = process.env.TRACKDRAW_STUDIO;
assert(studio, "Set TRACKDRAW_STUDIO to a trusted Studio checkout");

// Use the same browser and Three.js build for both sides. Never ship Studio
// code in the viewer or keep screenshots that depend on a particular GPU.
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * as THREE from "three";
      export { createSportsHall as viewer } from "./packages/viewer/src/lib/track/sports-hall";
      export { createSportsHall as studio } from "studio-hall";
    `,
  },
  alias: {
    "studio-hall": resolve(studio, "src/lib/track/sports-hall.ts"),
    three: resolve("node_modules/three"),
  },
  bundle: true,
  globalName: "venues",
  write: false,
});
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" }),
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const quality of ["low", "full"]) {
    const differences = await page.evaluate((quality) => {
      const { THREE, viewer, studio } = window.venues;
      const field = { width: 46, height: 42, ceilingHeight: 11 };
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(640, 440);
      const camera = new THREE.PerspectiveCamera(46, 640 / 440, 0.05, 500);
      function capture(create) {
        const hall = create(field, quality, "alkmaar");
        const scene = new THREE.Scene();
        scene.add(hall.group);
        const lines = hall.group.getObjectByName("court-markings");
        const images = {
          floor: lines.parent.material.map.image.toDataURL(),
          markings: lines.material.map.image.toDataURL(),
        };
        // The interior pose also exercises the full-quality reflector.
        for (const [view, position] of Object.entries({
          overview: [23, 66, 79],
          interior: [8, 5, 37],
        })) {
          camera.position.set(...position);
          camera.lookAt(23, 0, 21);
          hall.updateCamera(camera.position);
          renderer.render(scene, camera);
          images[view] = renderer.domElement.toDataURL();
        }
        hall.dispose();
        return images;
      }
      const reference = capture(studio);
      const actual = capture(viewer);
      renderer.dispose();
      return Object.keys(reference).filter(
        (key) => reference[key] !== actual[key]
      );
    }, quality);
    assert.deepEqual(errors, []);
    assert.deepEqual(
      differences,
      [],
      `Alkmaar (${quality}) differs from Studio: ${differences.join(", ")}`
    );
    console.log(`Alkmaar (${quality}) matches Studio`);
  }
} finally {
  await browser.close();
}
