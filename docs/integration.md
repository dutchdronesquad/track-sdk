# Integration guide

For project selection, backend authentication and pinned event snapshots, see the [CMS integration guide](cms.md).

Try the [developer portal](https://developers.trackdraw.app/), [playground](https://developers.trackdraw.app/playground), [API explorer](https://developers.trackdraw.app/explorer), [CMS simulation](https://developers.trackdraw.app/cms) for practical website embeds and the [developer examples](https://developers.trackdraw.app/examples) for live previews, copyable HTML/JavaScript and sample tracks. These examples follow the current development source and may include options not yet available in the latest npm release.

## Simple website embed

Use `mountTrack` from `@trackdraw/viewer` to load a public snapshot or archive and show it in an existing element. It includes snapshot validation, renderer compatibility checks and archive texture cleanup. This API follows development source and will be available in the next npm release; use `createTrackDrawViewer` with current releases until then.

```ts
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

const viewer = await mountTrack("#track", {
  source: "/track.snapshot.json",
  initialView: "3d",
});
viewer.update({ theme: "dark" });
await viewer.setSource("/final.snapshot.json");
// On removing the embed:
viewer.destroy();
```

Give the element an explicit height, for example `<div id="track" style="height: 420px; width: 100%"></div>`. `source` accepts a JSON snapshot URL, a `.tdviewer.zip` URL, a `URL`, a local `File`/`Blob`, or a snapshot object. URL archives should use a `.zip` extension or a ZIP response content type. Public URLs need to permit browser CORS access; keep private API credentials on your server. For TrackDraw REST responses, adapt `response.data` with `viewerSnapshotFromApi` before passing that snapshot as `source`.

`update()` merges display options, preserving unspecified options, callbacks and the track. Pass `undefined` to clear an optional option. `setSource()` validates before replacing the current viewer, preserves display options and resets the camera for the new track. A failed load rejects and leaves the current track visible. Rapid switches use the latest request; superseded requests and loads cancelled by `destroy()` resolve to `false`, successful replacements resolve to `true`. `destroy()` is idempotent and releases archive object URLs after unmounting. No extra `assets.dispose()` is needed.

Loading errors are rejected promises, so show feedback in your host page. During a component lifecycle, cancel the initial load if the container is removed before the handle arrives:

```ts
const controller = new AbortController();
let viewer: Awaited<ReturnType<typeof mountTrack>> | undefined;
// Register this with your framework's cleanup hook before starting the load.
const cleanup = () => {
  controller.abort();
  viewer?.destroy();
};
try {
  viewer = await mountTrack(container, {
    source: "/track.tdviewer.zip",
    signal: controller.signal,
  });
} catch (error) {
  if (!controller.signal.aborted) showTrackError(error);
}
```

The signal applies to initial loading. Later `setSource()` loads are managed by the handle and cancelled by subsequent source changes or destruction. Use the low-level mount interface below for already prepared designs and custom asset resolvers.

## Mount API

Import `createTrackDrawViewer` from `@trackdraw/viewer` or `@trackdraw/viewer/mount`. Give it an empty, host-owned `HTMLElement` with an explicit width and height, plus `TrackDrawViewerOptions`. Keep the returned handle for updates and cleanup:

- `update(options)` replaces the options; pass the complete set, including `design` and any callbacks or asset resolver you want to retain.
- `destroy()` unmounts the viewer. Call it before removing or reusing the container. If you created archive asset URLs, dispose of those after destroying the viewer.

The renderer is browser-only. In React or another component framework, mount it after the container exists and destroy it during cleanup. Keep updates on the existing handle rather than mounting another viewer in the same container. There is no public React component or `@trackdraw/viewer/react` entry point.

### Viewer options

These names describe the development build. The [React example](../demo/control-examples.ts) uses `useSyncExternalStore` and aborts a pending mount during cleanup. The [HTML example](../examples/controller.html) uses the same controls without React.

| Option                            | Purpose                                                                                                                                                                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`, `signal`                | `mountTrack` takes a track source and an optional abort signal for the initial load.                                                                                                                                         |
| `design`, `assetResolver`         | `createTrackDrawViewer` takes a prepared design and an optional resolver that overrides `assetsBaseUrl`.                                                                                                                     |
| `view`, `onViewChange`            | Start in `"2d"` or `"3d"`. Supplying both makes the view controlled. The callback receives requests and the host must update `view` to accept one. Without the callback, a visitor can change the starting view.             |
| `onViewStateChange`               | Reports effective `{ view, available3D }` after WebGL detection and fallback.                                                                                                                                                |
| `scene`, `onSceneChange`          | Use `"auto"` for the saved venue or grid. Choose `"grid"`, `"daylight"`, `"hall"` or `"alkmaar"` explicitly. The callback receives scene selections.                                                                         |
| `background`                      | `"framed"` starts in 2D. `"transparent"` starts in 3D with a bounded course and no surrounding scenery.                                                                                                                      |
| `controls`                        | `false` hides buttons. `"auto"` enables view, camera and available flight controls. An array selects from `"view"`, `"scene"`, `"camera"`, `"flight"` and `"fullscreen"`.                                                    |
| `scenes`                          | Scenes to offer when the scene picker is enabled. Defaults to all scenes.                                                                                                                                                    |
| `layers`                          | Partial object with boolean `raceLine`, `obstacleNumbers`, `grid` and boolean or `"auto"` `curtain`. Auto hides the curtain during playback and pause. Hiding the line leaves playback available.                            |
| `interaction`                     | `"page"` shares gestures, `"full"` captures gestures and `"none"` disables course input.                                                                                                                                     |
| `camera3D`, `camera`              | Override the framed overview with `position`, `target` and optional positive `minDistance` in metres. Use `camera: { rotate: true }` to start rotating.                                                                      |
| `flight`                          | Pass `{}` to enable framed playback. Options are `autoplay`, `loop` (closed laps only), `speed` (1–40 m/s, default 7), `raceLineId` (first flyable line by default), `fov` (40–120°), `uptilt` (0–60°) and `bankingEnabled`. |
| `show3DAxes`, `showSafetyNets`    | Enable the orientation overlay or toggle the Alkmaar safety nets.                                                                                                                                                            |
| `theme`, `unitSystem`             | Light, dark or automatic theme and metric or imperial display units.                                                                                                                                                         |
| `labels`                          | Override individual strings or the grid label formatter.                                                                                                                                                                     |
| `assetsBaseUrl`, `gateBackColors` | Resolve catalog assets against a base URL or supply transient panel back colours by shape ID.                                                                                                                                |
| `forceWebglUnsupported`           | Simulate the 2D fallback in tests.                                                                                                                                                                                           |

Released 1.x aliases remain available with one development warning per name. Prefer `view` over `initialView`, `scene` over `scene3D`, and `background` over `presentation`. Move `showGrid3D`, `showRaceLineCurtain` and `showObstacleNumbers` into `layers`. Replace `showViewControls`, `showScenePicker` and `showResetControl` with `controls`. Reapplying unchanged settings keeps visitor choices. Reduced motion suppresses automatic rotation and autoplay. Explicit commands remain available.

### Commands and state

`getState()` returns a stable frozen snapshot. Read it once when mounting. Subscribe with `const off = viewer.on("statechange", render)` and call `off()` during cleanup. Notifications are batched per viewer. Subscriptions survive `setSource()` and end at `destroy()`. See the two update contracts above.

- `setView(view)`, `setScene(scene)` and `setLayers(partial)` change the display. Entering 2D pauses a flight. Returning to 3D keeps that position paused.
- Wait for `cameraReady`. Use `camera.fit()` to restore the opening overview, `camera.top()` to look down, and `camera.rotate()` or `camera.rotate(false)` to start or stop rotation. The legacy `resetOverview()` requests a reset without returning a result.
- `camera.getPose()` returns a copy of `{ position, target }` or `null` when unavailable. Pass two distinct finite `[x, y, z]` triples in metres to `camera.setPose(pose)`. Y points up. Orbit limits apply.
- `flight.play()` starts or resumes, `flight.pause()` holds the current position and `flight.stop()` returns to orbit. `flight.seek(seconds)` pauses between zero and `durationSeconds` inclusive. `flight.setSpeed(metresPerSecond)` accepts 1–40 and preserves the track position.
- Display, camera and flight commands return a boolean indicating acceptance, except the pose getter. Rendering is asynchronous.

State includes `view`, `available3D`, `scene`, `sceneFit` (`"fits"` or `"too-large"`), frozen `layers`, `cameraReady`, `cameraMode` (`"orbit"`, `"rotate"`, `"top"`, `"flight"` or `"paused"`), `flightAvailable`, `timeSeconds`, `durationSeconds` and `speedMps`. When switching to Alkmaar the course is centred at true scale even if it exceeds the infield.

| Event            | Payload and timing                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `statechange`    | Current snapshot after changes, including built-in buttons and fallback.                                                                                            |
| `flightprogress` | Snapshot after a seek or playback movement, about ten times per second.                                                                                             |
| `flightend`      | Snapshot after natural completion. Stopping or repeating a lap does not fire it.                                                                                    |
| `error`          | Runtime `{ code, message }` with `"asset-failed"` or `"webgl-lost"`. Initial load errors reject the mount promise. A failed replacement also rejects `setSource()`. |

By default a wheel or vertical swipe scrolls the page. Hold Ctrl or Cmd while scrolling to zoom, swipe horizontally to pan in 2D or orbit in 3D, or use two fingers to zoom and pan. Override `labels.wheelHint` to translate the zoom hint. Fullscreen automatically captures gestures in page mode. Built-in buttons still work with `interaction: "none"`.

The floating toolbar stays in place when you switch views. Use **More options** to fit the track in either view or choose a top view or slow rotation in 3D. Set `controls: ["flight", "view", "camera", "scene", "fullscreen"]` to include the optional scene and fullscreen controls. Limit the scene list with `scenes: ["auto", "grid", "hall"]`. Fullscreen requires browser and embed permission.

Choose **Fly** to start a flight. Arrow keys on the timeline pause and seek by half a second. Escape closes the menu or stops the flight. **If you enable autoplay with `controls: false`, you must provide your own pause control** that calls `viewer.flight.pause()`.

Set `theme: "auto"` to follow the system colour scheme. The toolbar has light and dark defaults. Override `--trackdraw-surface`, `--trackdraw-text`, `--trackdraw-border`, `--trackdraw-active` and `--trackdraw-accent` on the viewer container to match your site.

## Portable track contract

`ViewerDesignSnapshot.design` is accepted directly as the `design` option of `createTrackDrawViewer`. It contains `version: 2`, `title`, `field`, `shapes`, and `updatedAt`; editor storage, inventory, ownership, and account data are not required. Validate untrusted JSON with `validateViewerDesignSnapshot` before rendering. Validation requires each shape kind's geometry, strips unknown fields, limits counts/dimensions and rejects duplicate IDs. `isViewerCompatible` checks the renderer floor and required capabilities separately.

For snapshot JSON received from a file or API, validate before mounting:

```ts
import { validateViewerDesignSnapshot } from "@trackdraw/viewer/snapshot/schema";
import {
  isViewerCompatible,
  RENDERER_VERSION,
  RENDERER_CAPABILITIES,
} from "@trackdraw/viewer/snapshot/version";

// candidate is parsed JSON from your application's input.
const snapshot = validateViewerDesignSnapshot(candidate);
if (
  !isViewerCompatible(snapshot.requiredViewer, {
    rendererVersion: RENDERER_VERSION,
    capabilities: new Set(RENDERER_CAPABILITIES),
  })
) {
  throw new Error("This track requires a newer viewer.");
}
// Pass snapshot.design to createTrackDrawViewer.
```

Catch validation and compatibility errors in the host and show an appropriate message before replacing an existing preview. The mount API does not perform these snapshot checks for you.

TrackDraw's REST API retains its existing snake_case response. Pass its `response.data` through `viewerSnapshotFromApi` (also exported at `./snapshot/api`) to obtain the same camelCase snapshot as a local export; private project provenance is stripped. Do not pass raw API shapes directly to the renderer.

`getViewerSnapshotId` computes a deterministic SHA-256 identifier from validated public content. Property insertion order and asset/capability ordering do not change the ID. Geometry, display metadata, source update time and asset hashes do. Build the snapshot, validate it, then set `snapshotId` to this ID.

Online texture URLs are stable and may receive compatible artwork updates independently of viewer releases. Snapshot asset hashes describe a captured revision, not a runtime pin on the online host.

## Offline track archives

[Check a snapshot locally](https://developers.trackdraw.app/docs/snapshots#check) or [download the offline example](https://developers.trackdraw.app/docs/archives). In Studio, Export → Viewer Snapshot produces a ZIP. Extract snapshot.json for JSON-only use.

A `.tdviewer.zip` contains `snapshot.json` and exactly the texture files listed in its manifest, under `assets/...`. It contains no executable code. The viewer's static script/CSS must be installed separately on the host. MultiGP images are included only for the track that uses them, not redistributed inside this npm package.

```ts
import {
  createTrackDrawViewer,
  assertViewerSnapshotSupported,
} from "@trackdraw/viewer";
import {
  readViewerArchive,
  createViewerArchiveAssets,
} from "@trackdraw/schema/snapshot/archive";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

const archive = readViewerArchive(new Uint8Array(await file.arrayBuffer()));
assertViewerSnapshotSupported(archive.snapshot);
const assets = createViewerArchiveAssets(archive);
const viewer = createTrackDrawViewer(container, {
  design: archive.snapshot.design,
  assetResolver: assets.assetResolver,
  theme: "light",
});
// When removing the preview:
viewer.destroy();
assets.dispose();
```

The static global exposes the same archive reader/object-URL helper alongside `createTrackDrawViewer`. See [the plain HTML example](../examples/static.html). For persistent hosting, store the verified archive files locally and use `assetsBaseUrl` pointing at their parent directory instead of temporary object URLs. Complete validation before replacing an existing event attachment.

`createViewerArchiveWithCurrentAssets(snapshot, readAsset)` captures the current approved texture bytes and updates the archive manifest and snapshot ID. Use it when exporting from the live asset host; old archives remain readable and retain their own byte-integrity checks.

`createViewerArchive(snapshot, readAsset)` lets browser exports and backend API adapters build the same archive. It never fetches implicitly: the caller supplies approved local bytes or an approved fetcher. It verifies catalog manifest completeness, stable snapshot identity, sizes and SHA-256 hashes before returning bytes. Import rejects missing, extra, duplicate and unsafe paths, corrupt assets, and oversized archives (4 MB snapshot, 8 MB per asset, 64 MB archive/expanded total). Hashes check integrity, not authorship. V1 supports the installed catalog assets only; user-uploaded imagery/maps are outside this contract.

## Runtime and lifecycle

Provide an explicitly sized container, e.g. `height: 420px; width: 100%`. Each viewer owns its theme and viewport; no host-wide reset, storage, account calls or analytics are installed. Choose `theme`, `unitSystem`, `labels`, `initialView`, and `showObstacleNumbers` per instance. `assetResolver` overrides `assetsBaseUrl` when supplied.

2D-only instances do not mount a WebGL renderer or load 3D textures. Once visited, a hidden 3D scene pauses its frame loop while retaining its camera. 3D requires WebGL2; unavailable or failed initialization/context loss leaves the existing 2D view usable. `destroy()` unmounts the React root and releases instance resources. The watermark is embedded and requires no CDN CORS configuration; externally hosted catalog textures still require the asset host to permit CORS.

Use a modern browser with ES modules, ResizeObserver, and CSS nesting support; WebGL2 is optional. The static artifact bundles React and all JavaScript dependencies. The ESM mount API also bundles React internally and requires no React installation in the host. ESM consumers need a bundler that resolves the package chunks. Serve the static JavaScript and CSS locally for cold offline use.

## Shared data package

Import new snapshot/asset helpers and types from `@trackdraw/schema`, including `viewerSnapshotFromApi`. Validate renderer compatibility with `assertViewerSnapshotSupported(snapshot)` from the viewer before mounting. Existing viewer data subpaths remain available through 1.x with the legacy archive support checks. See [Shared schema migration](schema-migration.md) for the producer adapter boundary and release order.

## Registry artwork and offline archives

`@trackdraw/schema/appearance/registry` owns source-aware shape references, validation, discovery, resolution and the gate panel mappings. Standard 5 × 5 ft panel-frame gates advertise `gate-standard-v1`; Championship 7 × 6 ft gates advertise `gate-championship-v1`. Club sheets use independent front-view left/right panels. Original MultiGP Championship normal/red artwork retains its shared side-image rotation. Keep the reference when metadata, artwork or a future source/template is unavailable; the renderer uses its existing geometry and a safe fallback.

A `ViewerDesign` may include `appearances`, containing validated resolved mappings and usage metadata. Pass `archive.snapshot.design` unchanged to the viewer, together with `createViewerArchiveAssets(archive).assetResolver`. Cold offline rendering uses the embedded appearance mapping and panel bytes; texture warmup must not request the overridden MultiGP artwork. Keep the asset URLs alive until the viewer is destroyed.

Archives require each requested appearance to be resolved and its portable permission to be `allowed`. The DDS collection permits this usage. Archive creation reports unavailable references and denied usage before producing a download, and stores current asset integrity data and attribution. Existing archives without appearances remain supported.

## Flight timing

Import `createFlightTiming`, `normalizeFpvSettings` and `advanceFpvProgress` from `@trackdraw/schema/geometry/flight-timing`. Pass the actual 3D flight path length, including any approach, and the approach length in metres to `createFlightTiming`. For a repeating lap, use the lap length alone. Divide the returned `playbackLength` by `speedMps` for the duration in seconds. The SDK preserves fractional speeds. Use `sample(progress)` to map elapsed progress from 0 to 1 to the path fraction and take-off lift.

## Measuring a Race Line

Use `getRaceLineMetrics(line.points)` from `@trackdraw/schema/geometry/race-line-metrics` for the horizontal distance and elevation samples. Use `polylineLength3D(line.points)` to include changes in height. These functions measure only the supplied segments. They do not smooth the path, close the lap or add a lead-in. For playback timing, read `viewer.getState().durationSeconds` once the flight is available.

For a smoothed preview, import `getPolyline2DPoints` and `smoothPolyline3D` from `@trackdraw/schema/geometry/race-line-smoothing`. Pass `{ closed: line.closed, samplesPerSegment: 18 }` to match the viewer. If `line.smooth === false`, pass `smooth: false` to the 2D helper and use the supplied 3D points directly to preserve pre-sampled bends.

To match the viewer’s 3D curve resolution, pass those sampled 3D points to `getAdaptiveCurveSegments(points, 12)` from `@trackdraw/schema/geometry/race-line-segments`. This controls how many segments draw the curve. Playback duration is independent of this setting.

For direction arrows, use `@trackdraw/schema/geometry/race-line-arrows`. The 2D viewer calls `arrowMarkersAlongCurve` with its existing plan samples. The 3D viewer uses `arrowDistances` with a minimum spacing of one metre and takes the direction from the curve tangent. Both use `line.arrowSpacing ?? 15` in metres when `line.showArrows` is enabled.

## Placing a course in Alkmaar

Use `getAlkmaarPlacement(design, localBounds)` from `@trackdraw/schema/geometry/venue-placement`. The callback receives an obstacle and pixels per metre. Return its unrotated local rectangle in pixels or `null` to skip it. The helper accounts for rotation, Race Lines and lead-ins, and ignores labels. Apply the returned XYZ offset in metres with vertical Y. An oversized course stays at its original scale and sets `tooLarge`. Native Alkmaar designs keep their coordinates.

## Alkmaar venue coordinates

Use `@trackdraw/schema/geometry/alkmaar` to read the model dimensions and sample the bank without a renderer. The court measures 46 × 42 m. The origin of `bankPoint(distance, across)` is the court centre. For a top-left field origin, add half the court width to x and half the height to y. Use the original z for elevation. The bank is an approximation for display.

The estimated building layout is available from `@trackdraw/schema/geometry/alkmaar-shell`. The wall perimeter uses horizontal XZ coordinates in metres from the centre. Each wall’s `clearance(x, z)` is positive inside. Use `roofHeight(z)` for the central pitch and `roofFacet(a, b, c).heightAt(x, z)` for a folded panel with XYZ vertices and vertical Y. Points outside that triangle return `undefined`.

## Comparing geometry with Studio

The SDK test suite checks three fictional courses from `@trackdraw/schema/testing/geometry`. These Node.js fixtures stay out of browser builds. To compare a trusted Studio checkout with dependencies installed, run the following from the SDK root.

```sh
TRACKDRAW_STUDIO=../trackdraw npx vitest run tests/geometry/studio-parity.test.ts
```

The command runs both implementations against the same fixed expectations. Studio and the SDK use different distance tables, so the Studio comparison allows 2 mm in flight length, 1 mm per camera coordinate, 0.001 per up-vector component and 0.0001 radians of bank. The comparison checks all smoothed 2D and 3D points, adaptive segment counts, 2D arrow positions and angles, elevation samples, planar length and Alkmaar dimensions. The Alkmaar comparison samples the inner edge, measuring line and outer edge every half metre along the lap. The viewer also checks centring and overflow when adapting a course to Alkmaar. Studio uses native venue coordinates.

To compare the Alkmaar floor with Studio in Chrome, run the following command. Set `CHROME_PATH` if Chrome is installed outside its default location. The test compares the floor and markings textures pixel for pixel, then checks the overview and interior at both quality levels in the same browser.

```sh
TRACKDRAW_STUDIO=../trackdraw node tests/geometry/alkmaar-floor.browser.mjs
```

When a comparison fails, inspect the input geometry and sampling before changing expected values. The reference values come from the SDK at `26f69d3` and were checked against Studio at `9103432d`.
