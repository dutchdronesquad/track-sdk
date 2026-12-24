# TrackDraw Viewer

<!-- PROJECT SHIELDS -->

[![npm version][npm-shield]][npm-url]
[![npm downloads][downloads-shield]][npm-url]
[![Types][types-shield]][npm-url]
[![License][license-shield]](LICENSE)
![Project Stage][project-stage-shield]
![Project Maintenance][maintenance-shield]

[![Linting][linting-shield]][linting-url]
[![Tests][tests-shield]][tests-url]
[![Publish to npm][publish-shield]][publish-url]

Embed interactive 2D and 3D FPV race tracks in your website or application. **@trackdraw/viewer** renders portable [TrackDraw](https://trackdraw.app) track designs in a read-only viewer, with a plain JavaScript API and support for offline track archives.

- **2D and 3D views** with per-instance themes, measurement units, labels, and obstacle numbering.
- **Portable track data** with validation and renderer compatibility checks.
- **Offline viewing** from `.tdviewer.zip` archives containing a track and its catalog textures.
- **Self-contained integration** with scoped styles and no TrackDraw account or editor state required.

## Installation

For an application with a JavaScript bundler:

```sh
npm install @trackdraw/viewer
```

No separate React installation is needed. Import the viewer stylesheet once; no Tailwind configuration is required in the host application.

For a site without a bundler, use the [plain HTML integration](#plain-html).

## Quick start

The default API bundles its own rendering runtime. Your application does not need React. `mountTrack` loads and validates snapshot JSON or an offline archive, checks renderer compatibility and manages archive textures. Catch loading errors in your page; use an `AbortSignal` when your component can unmount during loading. See the [integration guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/integration.md#simple-website-embed) for cleanup and error handling. This API follows the development source and will be available in the next package release.

```ts
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

// #track is an existing element, e.g. <div id="track" style="height: 420px"></div>.
const viewer = await mountTrack("#track", {
  source: "/track.snapshot.json", // A public snapshot URL, .tdviewer.zip URL or File.
  initialView: "3d",
});

viewer.update({ theme: "dark" }); // Other options and the track are preserved.
await viewer.setSource("/final.snapshot.json"); // Validated before replacing the track.
viewer.destroy(); // Unmount and release archive textures when removing the embed.
```

## Plain HTML

Copy `dist/static/trackdraw-viewer.global.js` and `dist/static/trackdraw-viewer.css` from the installed package to your site's public files. The JavaScript bundle includes React and its other JavaScript dependencies.

```html
<link rel="stylesheet" href="/vendor/trackdraw-viewer.css" />
<div id="track" style="height: 420px; width: 100%"></div>
<script src="/vendor/trackdraw-viewer.global.js"></script>
<script>
  // Provide a validated, compatible viewer snapshot from your application.
  const viewer = TrackDrawViewer.createTrackDrawViewer(
    document.getElementById("track"),
    { design: snapshot.design, theme: "light" }
  );
  window.addEventListener("pagehide", () => viewer.destroy());
</script>
```

See the [complete HTML example](https://github.com/dutchdronesquad/track-sdk/blob/main/examples/static.html) for archive upload, validation, error handling, and cleanup.

## Track data

A viewer snapshot contains the track geometry, display metadata, required renderer capabilities, and an asset manifest. It does not require editor storage, inventory, ownership, or account data.

For imported JSON, use `validateViewerDesignSnapshot` from `@trackdraw/viewer/snapshot/schema`, then check `isViewerCompatible` from `@trackdraw/viewer/snapshot/version` before rendering. Validation and renderer compatibility are separate checks.

For TrackDraw REST API responses, pass `response.data` through `viewerSnapshotFromApi` from `@trackdraw/viewer/snapshot/api`. Raw API shapes use a different format and should not be passed directly to the viewer.

The [integration guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/integration.md) includes a validation example, mount options, external 2D/3D controls, and archive creation.

## Offline viewing and assets

A `.tdviewer.zip` archive carries `snapshot.json` and the catalog textures used by that track. Load it with `readViewerArchive`, then use `createViewerArchiveAssets` to provide an `assetResolver` to the viewer. Dispose of the asset URLs after destroying the viewer. The [integration guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/integration.md#offline-track-archives) includes a complete example.

Install the viewer JavaScript and CSS locally for offline use; archives contain data and images, not executable code. User-uploaded imagery and maps are outside the current archive format.

Online catalog textures load from `https://assets.trackdraw.app` by default. Set `assetsBaseUrl` or `assetResolver` to use your own local assets; `assetResolver` takes precedence. Third-party catalog textures are not bundled in the npm package. The TrackDraw watermark is embedded and requires no network request.

## Browser support

Use a modern browser with ES modules, ResizeObserver, and CSS nesting support. The 3D view requires WebGL2; the 2D view remains available when WebGL2 is unavailable or 3D initialization fails.

Each viewer owns its theme and viewport. Styles are scoped to the viewer, and the package does not install account calls, analytics, or persistent browser storage. A 2D-only viewer does not mount a WebGL renderer or load 3D textures.

## Development and support

See [Contributing](https://github.com/dutchdronesquad/track-sdk/blob/main/CONTRIBUTING.md) for local setup, validation commands, and dependency maintenance, and [Publishing](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/publishing.md) for the release workflow.

Report bugs or request features in [GitHub Issues](https://github.com/dutchdronesquad/track-sdk/issues). For rendering problems, include the viewer version, browser, and a minimal track that reproduces the issue.

## License

[Apache-2.0](LICENSE). See [NOTICE.md](NOTICE.md) for attribution and third-party asset information.

<!-- LINKS -->

[downloads-shield]: https://img.shields.io/npm/dm/@trackdraw/viewer.svg
[license-shield]: https://img.shields.io/github/license/dutchdronesquad/track-sdk.svg
[linting-shield]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/linting.yml/badge.svg
[linting-url]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/linting.yml
[maintenance-shield]: https://img.shields.io/maintenance/yes/2026.svg
[npm-shield]: https://img.shields.io/npm/v/@trackdraw/viewer.svg
[npm-url]: https://www.npmjs.com/package/@trackdraw/viewer
[project-stage-shield]: https://img.shields.io/badge/project%20stage-stable-green.svg
[publish-shield]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/publish.yml/badge.svg
[publish-url]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/publish.yml
[tests-shield]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/tests.yaml/badge.svg
[tests-url]: https://github.com/dutchdronesquad/track-sdk/actions/workflows/tests.yaml
[types-shield]: https://img.shields.io/npm/types/@trackdraw/viewer.svg

## Shared schema

This repository contains two npm workspaces: `packages/schema` publishes `@trackdraw/schema` for portable snapshot types, validation, identity, archives and asset helpers; `packages/viewer` publishes `@trackdraw/viewer` for rendering. Data producers can use schema without installing a renderer. Existing viewer data subpaths remain available through viewer 1.x; see [Shared schema migration](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/schema-migration.md). Both packages share a release version, with schema published first.

## Course and environment

Framed viewers default to `scene3D: "auto"`, which uses the saved venue or falls back to the grid. Set `scene3D` to `"grid"`, `"daylight"`, `"hall"` or `"alkmaar"` to choose a starting scene.

```js
const viewer = await mountTrack("#track", {
  source: snapshot,
  initialView: "3d",
  scene3D: "alkmaar",
  showScenePicker: true,
  onSceneChange: (scene) => console.log(scene),
});

// Return to the project's venue from a host control.
viewer.update({ scene3D: "auto" });
```

The optional picker appears only in framed 3D, independently of `showViewControls`. Visitor choices trigger `onSceneChange` and persist across partial updates and source changes within the same mount. Customize the text with `labels.scenePicker` and `labels.scenes`.

Choosing Alkmaar for a different venue centers the course on the 46 × 42 m infield in 3D only. The original coordinates and scale stay intact, so oversized courses may extend beyond the floor. Courses saved for Alkmaar keep their intended placement, including routes over the banking.

Use `showGrid3D` to overlay the planning grid on scenery and `showSafetyNets` to control the Alkmaar nets. Transparent presentation keeps its bounded field. The Alkmaar model approximates the banking and building envelope.

Both views render gym benches and vaulting boxes at their stored dimensions. Race Lines use a blue–purple–orange height scale and a separate dashed approach from the pads. Framed 3D shows the translucent curtain by default. Transparent presentation hides it. Override either default with `showRaceLineCurtain`. The Race Line and its ground trace stay visible. Hosts can override `labels.raceLineStart` and `labels.raceLineStartFinish`. In 3D, the ceiling outline follows the field height setting and the height label respects `unitSystem`.

## Release notes for the next version

The wheel now scrolls the surrounding page by default. Hold Ctrl or Cmd while scrolling to zoom. Set `interaction: "full"` to restore direct wheel zoom and capture touch gestures. In the default `"page"` mode, vertical swipes scroll the page, horizontal swipes pan or orbit, and two fingers zoom and pan. Fullscreen captures gestures automatically. Use `"none"` to disable course gestures while keeping buttons available.

Framed 3D fits the field and obstacles on load, track or scene changes, and resize until you move the camera. Reset fits the current viewport again. An explicit `camera3D` overrides this framing. Set `show3DAxes: true` to restore the orientation axes. The first `onViewStateChange` callback now waits for WebGL detection.

## Fly-through and camera controls

Use a Race Line to show the course from a pilot’s perspective. For a looping event display, start in 3D and enable autoplay.

```js
const viewer = await mountTrack("#track", {
  source: snapshot,
  initialView: "3d",
  scene3D: "auto",
  showViewControls: false,
  show3DAxes: false,
  flyThrough: { autoplay: true, loop: true, showControls: false },
});
```

For an interactive embed, set `flyThrough: { loop: true }` and `showCameraControls: true`. Visitors can start, pause, resume or stop a flight, toggle top view and rotate the overview. The controls only appear in framed 3D. Drag the timeline or use the arrow keys to pause at a specific point, then press Resume. The built-in 3D toolbar floats over the course when camera or flight controls are enabled. Compact embeds show icons for top view and rotation. Set `autoRotate: true` to orbit the current target once per minute, including in transparent presentations. All motion is opt-in. When both modes are requested, a playable flight takes priority.

- A single flight starts at the pads when the closed route has an approach. A looping flight skips the approach and repeats only the closed lap. Open lines always finish at the final waypoint. The camera returns to the previous orbit on stop or completion.
- The first usable Race Line is selected unless `flyThrough.raceLineId` names a specific line. Missing or stationary routes leave the overview available. The height curtain stays hidden during flight and pause. Switching to 2D suspends playback. Call `viewer.resetOverview()` to exit playback or rotation.
- Configure `speedMps` (1–40, default 7), vertical `fov` (40–120°, default 72°), `uptilt` (0–60°, default 0°) and `bankingEnabled` (default true) inside `flyThrough`. For manual playback, `autoplay` and `loop` default to false and `showControls` defaults to true.
- Localize the buttons through `labels.topView`, `rotate`, `flyThrough`, `pauseFlight`, `resumeFlight`, `flightPosition` and `stopFlight` in the same labels object.

## Transparent 3D presentation

Mount a floating, interactive course directly on a light or dark host background:

```js
import { createTrackDrawViewer } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

const viewer = createTrackDrawViewer(document.querySelector("#course"), {
  design: snapshot.design,
  presentation: "transparent",
});
// Give #course a height (for example 420px). Optional host-owned reset button:
document.querySelector("#reset").onclick = () => viewer.resetOverview();
```

`presentation` defaults to `"framed"`, preserving existing 2D/3D embeds. `"transparent"` defaults to 3D, hides the toolbar and axes, and shows a minimal accessible **Reset overview** button. Override `showViewControls`, `show3DAxes`, and `showResetControl` independently; use `showResetControl: false` when supplying host controls. Host framing remains host-owned. The viewer's styles remain scoped to `.trackdraw-viewer`.

The alpha-transparent WebGL canvas retains the bounded field plate, obstacles, textures and racing line, without sky, fog or surrounding terrain. Its canonical 46° perspective overview uses direction `[-14, 18, 20]` and 15% padding, matching TrackDraw's transparent PNG export. Actual scene bounds (including obstacle height) and the container aspect ratio determine target and distance. Loading geometry, design updates, resizing and `resetOverview()` refit the course. Orbit and zoom remain interactive on desktop and touch. The canonical preset takes precedence over `camera3D` in this mode.

If WebGL is unavailable or fails, the viewer displays the existing 2D fallback with an accessible explanation. `onViewStateChange` reports the effective view for host controls. Loading, fallback and reset copy can be customized through `labels.loading3D`, `labels.unavailable3D`, and `labels.resetOverview`. A fallback is a normal 2D canvas, rather than a transparent 3D scene.

### Custom camera and flight controls

Both `mountTrack` and `createTrackDrawViewer` return the same controls. See the [plain HTML example](https://github.com/dutchdronesquad/track-sdk/blob/main/examples/controller.html) for a complete toolbar and timeline.

```js
const viewer = await mountTrack("#track", {
  source: "/track.snapshot.json",
  initialView: "3d",
  showViewControls: false,
  flyThrough: { showControls: false },
});

const button = document.querySelector("#play");
function render({ cameraReady, flightAvailable, cameraMode }) {
  button.disabled = !cameraReady || !flightAvailable;
  button.textContent = cameraMode === "flight" ? "Pause" : "Play";
}
render(viewer.getState());
const unsubscribe = viewer.on("statechange", render);
button.onclick = () => {
  if (viewer.getState().cameraMode === "flight") viewer.flight.pause();
  else viewer.flight.play();
};
```

- Commands return whether the request was accepted. Rendering is asynchronous. Wait for `cameraReady` before sending commands. Switching to 2D suspends playback and disables commands until 3D returns. Enable `flyThrough` in framed 3D with a flyable Race Line for flight commands.
- Use `camera.setView("top")`, `camera.setView("orbit")`, `camera.startRotation()`, `camera.stopRotation()` and `camera.reset()`. Orbit restores the previous orbit pose. Reset returns to the configured opening camera or fitted overview.
- Use `flight.play()`, `flight.pause()`, `flight.resume()`, `flight.seek(0.5)` and `flight.stop()`. Play also resumes a paused flight. Seeking pauses at a fraction from 0 to 1. Invalid positions return false. Stop returns to orbit.
- Each listener receives a read-only `ViewerState` snapshot with effective `view`, `available3D`, selected `scene` (including auto), `cameraReady`, `cameraMode`, `flightAvailable`, normalized `progress` and `durationSeconds`. Camera modes are orbit, rotate, top, flight and paused. Progress resets when leaving flight. Continuous playback reports about ten times per second at most.
- Subscribe to `statechange`, `viewchange`, `scenechange`, `camerachange`, `flightstart`, `flightpause`, `flightresume`, `flightprogress`, `flightstop` or `flightend`. Camera events report mode changes. Natural completion emits `flightend` and interruption emits `flightstop`. Both built-in and custom controls feed the same events.
- Call `unsubscribe()` to remove a listener. Subscriptions belong to one viewer, survive `setSource()` and are released by `destroy()`.

## Event CMS

Validate a versioned CMS record with `@trackdraw/schema/presentation`. The [CMS guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/cms.md) shows how to use `@trackdraw/viewer/server` to browse projects and serve live or pinned tracks without exposing credentials.
