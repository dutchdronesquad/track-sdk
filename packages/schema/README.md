# @trackdraw/schema

Portable TrackDraw snapshot types, validation, content identity, API-envelope conversion, offline ZIP archives, and asset references. The package runs in Node.js or a browser without importing React, Three.js, Konva, CSS, or a renderer. It performs no DOM initialization or implicit network requests.

```ts
import {
  viewerSnapshotFromApi,
  createViewerArchiveWithCurrentAssets,
  readViewerArchive,
  getRequiredViewer,
} from "@trackdraw/schema";

const snapshot = viewerSnapshotFromApi(apiResponse.data);
const requirements = getRequiredViewer(
  snapshot.design.shapes,
  snapshot.design.field
);
const bytes = await createViewerArchiveWithCurrentAssets(
  snapshot,
  readApprovedAsset
);
const archive = readViewerArchive(bytes);
```

`readApprovedAsset` supplies the bytes for each manifest entry. Archive helpers validate format, catalog asset completeness, identity, sizes, paths and SHA-256 integrity. A renderer must separately check `requiredViewer` before rendering. The package contains asset metadata and references, never third-party artwork bytes.

Gym benches and vaulting boxes use native `gymbench` and `vaultingbox` shapes with length, depth and height in metres. A polyline can carry a separate sampled `leadIn` of 2–10,000 XYZ points. Keep the approach out of lap distances. Set `smooth: false` for pre-sampled bends. The optional field properties `ceilingHeight` (metres) and `venue` (`"alkmaar"`) describe the course. Pass the field to `getRequiredViewer` to include its requirements.

Root exports and `snapshot/{types,schema,version,api,identity,archive}`, `assets/{manifest,texture-paths,asset-url}`, and `shape-types` subpaths are available. `getRequiredViewer` reports each shape kind and catalog organization actually used; it does not intersect requirements with one renderer's support list. The schema version and original renderer floor remain unchanged, independently of npm package versions.

See the repository's [integration guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/integration.md), [migration guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/schema-migration.md), and [publishing guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/publishing.md). This package and `@trackdraw/viewer` share a release version; schema publishes first.

## Presentation settings

Use `parsePresentation` or `presentationSchema.safeParse` from `@trackdraw/schema/presentation` to validate version 1 CMS records independently of the track design. See the [event CMS guide](https://github.com/dutchdronesquad/track-sdk/blob/main/docs/cms.md) for live project and pinned snapshot examples.

## Flight timing

Import `createFlightTiming`, `normalizeFpvSettings` and `advanceFpvProgress` from `@trackdraw/schema/geometry/flight-timing`. Pass the actual 3D flight path length, including any approach, and the approach length in metres to `createFlightTiming`. For a repeating lap, use the lap length alone. Divide the returned `playbackLength` by `speedMps` for the duration in seconds. The SDK preserves fractional speeds. Use `sample(progress)` to map elapsed progress from 0 to 1 to the path fraction and take-off lift.

## Race Line distances and elevation

```ts
import {
  getRaceLineMetrics,
  polylineLength3D,
} from "@trackdraw/schema/geometry/race-line-metrics";

const points = [
  { x: 0, y: 0 },
  { x: 3, y: 4, z: 12 },
];
const { totalLength2D, elevationSamples } = getRaceLineMetrics(points);
// 5 m horizontally, with samples [{ d: 0, z: 0 }, { d: 5, z: 12 }]
const length = polylineLength3D(points); // 13 m
```

All distances are in metres. Missing heights default to zero. A vertical segment keeps both elevations at the same horizontal distance. Use `distance2D(a, b)` or `distance3D(a, b)` for a single segment. The helpers measure consecutive points as supplied. Repeat the first point at the end to include the closing segment.

## Race Line smoothing

```ts
import {
  getPolyline2DPoints,
  smoothPolyline3D,
} from "@trackdraw/schema/geometry/race-line-smoothing";

const options = { closed: line.closed, samplesPerSegment: 18 };
const plan = getPolyline2DPoints(line.points, {
  ...options,
  smooth: line.smooth,
});
const flight =
  line.smooth === false ? line.points : smoothPolyline3D(line.points, options);
```

The viewer samples Catmull–Rom curves with 18 samples per segment. The helpers default to 8. Use a positive integer. Closed curves return to the first point. For separate segments with both endpoints, use `getPolylineSegment2DPoints` or `getPolylineSegment3DPoints`. The 3D helpers include elevation when measuring distances between control points and default missing heights to zero.

## 3D Race Line segment counts

```ts
import { getAdaptiveCurveSegments } from "@trackdraw/schema/geometry/race-line-segments";

const segmentCount = getAdaptiveCurveSegments(flight, 12);
```

Pass the sampled 3D points from the smoothing example above. The viewer uses a density of 12 segments per metre. The helper defaults to 6 and accepts finite, non-negative densities. It accounts for 3D length, the number of input points and changes of direction. Fewer than two points return zero. Otherwise the result stays between 32 and 360 segments.

## Race Line arrows

```ts
import { getPolylineArrowMarkers } from "@trackdraw/schema/geometry/race-line-arrows";

const markers = getPolylineArrowMarkers(line.points, line.arrowSpacing ?? 15, {
  closed: line.closed,
  smooth: line.smooth,
  samplesPerSegment: 18,
});
```

Each marker gives `x` and `y` in metres and `angle` in radians from the positive x-axis. If you already have sampled plan points, use `arrowMarkersAlongCurve(plan, spacing, closed)` and include the closing edge for a lap. The plan omits arrows when the line is shorter than one interval.

Use `arrowDistances(length, spacing, closed)` to iterate distances along your own curve. Open lines start one interval from the beginning and closed laps start half an interval in. The endpoint is excluded. The helpers distribute at most 1,000 arrows along a line.

## Placing a course in Alkmaar

Use `getAlkmaarPlacement(design, localBounds)` from `@trackdraw/schema/geometry/venue-placement`. The callback receives an obstacle and pixels per metre. Return its unrotated local rectangle in pixels or `null` to skip it. The helper accounts for rotation, Race Lines and lead-ins, and ignores labels. Apply the returned XYZ offset in metres with vertical Y. An oversized course stays at its original scale and sets `tooLarge`. Native Alkmaar designs keep their coordinates.

## Sportpaleis Alkmaar

```ts
import {
  alkmaarDimensions,
  bankPoint,
  outerEdge,
} from "@trackdraw/schema/geometry/alkmaar";

const bend = bankPoint(62.5, outerEdge);
const field = { ...design.field, ...alkmaarDimensions };
```

The first argument measures metres clockwise along the 250 m lap from the middle of a straight. Negative distances and extra laps wrap around. The second measures metres outwards along the slope. Use `innerEdge` and `outerEdge` for the edges and 0.2 for the measuring line. The returned x and y are relative to the court centre and z is height above the floor.

The module also exports the preview bounds (`alkmaarViewSize`) and safety net layout (`alkmaarNets`). The banking profile, bend radius and building envelope are visual estimates.

The estimated building layout is available from `@trackdraw/schema/geometry/alkmaar-shell`. The wall perimeter uses horizontal XZ coordinates in metres from the centre. Each wall’s `clearance(x, z)` is positive inside. Use `roofHeight(z)` for the central pitch and `roofFacet(a, b, c).heightAt(x, z)` for a folded panel with XYZ vertices and vertical Y. Points outside that triangle return `undefined`.

## Geometry fixtures for Node.js tests

Import `geometryFixtures` and `poseSettings` from `@trackdraw/schema/testing/geometry` in a test runner. The package root and the viewer do not import these fixtures. Browser resolution of this subpath is disabled.

Each case contains a fictional Race Line, selected smoothed 2D points, the planar control polygon length, the 3D flight and playback lengths, camera poses and the expected Alkmaar placement. Evaluate closed lines as seamless laps. Sample each pose independently at its normalized progress with zero previous bank, a 1/60 second frame and the supplied settings. Coordinates and lengths use metres. Bank angles use radians.
