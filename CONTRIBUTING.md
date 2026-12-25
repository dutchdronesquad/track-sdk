# Contributing

Use Node.js 24 and npm, matching the CI environment.

```sh
npm ci
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
npm run test:package
```

`npm ci` also builds both packages, schema before viewer through the `prepare` script. After making changes, run the checks above before opening a pull request. Package checks inspect emitted chunks and install a packed tarball in a temporary consumer without React; they prefer the npm cache and fetch missing dependencies from the registry.

## Build outputs

- `packages/schema/dist/` contains renderer-independent contract and asset entry points.
- `packages/viewer/dist/` contains the self-contained ESM mount API and lightweight snapshot/asset entry points. TypeScript declarations are emitted under `dist/`.
- `packages/viewer/dist/static/trackdraw-viewer.global.js` bundles the viewer and its JavaScript dependencies for plain HTML hosts.
- `packages/viewer/dist/static/trackdraw-viewer.css` contains scoped styles for both ESM and static consumers.

Renderer libraries, including React and React DOM, are build-time dependencies bundled into the ESM and static outputs. The viewer depends on schema; neither published package has peer dependencies. Keep the public mount types free of React imports.

Declarations are emitted with `tsc -p tsconfig.build.json`, separately from tsup. See each package's `tsup.config.ts` for the build configuration. Serve the repository with a local HTTP server after building to try [the static archive example](examples/static.html).

## Rendering sources

**Vendored, not shared, source.** Files under `packages/viewer/src/lib/` and `packages/viewer/src/components/` originated as copies of pure/leaf logic from the trackdraw app (`src/lib/track/*`, `src/components/canvas/*`, `src/hooks/*`) — not re-exports or a shared module. They will not automatically pick up future changes to trackdraw's originals; keep them in sync manually if the app's copy changes in a way that matters for rendering fidelity. A few app-only exports were intentionally dropped during vendoring (e.g. `design.ts`'s serialize/normalize/create functions, which pulled in map-reference and inventory-planning code this read-only viewer never needs) — see the file-level comments on the trimmed copies.

## Presentation validation

After building, serve the repository over HTTP and open [the transparent presentation example](examples/presentation.html). Check the small, large, elongated and rotated obstacles on light/dark page backgrounds and a narrow container. Orbit, zoom and reset; the alpha inspector reports clear, opaque and antialiased pixel counts plus an image signature that should return after reset. Exercise the explicit WebGL fallback. Before release, also validate one-finger orbit and two-finger pinch/zoom on a touch device; resizing a desktop viewport alone does not prove touch behavior.

## Dependency updates

[Renovate](.github/renovate.json) extends the shared [Dutch Drone Squad dependency policy](https://github.com/dutchdronesquad/.github/blob/main/renovate-base.json). Scheduling, labels, the dependency dashboard, GitHub Actions digest pinning and minor/patch automerge, and automated lock-file maintenance are maintained centrally.

The shared Node.js preset enables vulnerability alerts and groups npm minor and patch updates with automerge. Local rules group major updates for Radix UI and Vitest separately. Major updates do not enable automerge.

Renovate uses npm 11 for lockfile generation. npm 12.2.3 rejected the Tailwind Oxide WASM registry tarball with `EALLOWREMOTE` during the 4.3.3 to 4.3.5 update (see [npm/cli#9800](https://github.com/npm/cli/issues/9800)). Remove both the npm constraint and its `renovate-config` rule once a newer npm release can refresh Oxide in a clean checkout with the default remote policy and the resulting lockfile passes `npm ci`.

The Renovate GitHub App needs access to this repository, and the configuration must reach the default branch before it can take effect. Repository permissions and required status checks still govern merging. See the [Renovate configuration reference](https://docs.renovatebot.com/configuration-options/) for option behavior.

## Releases

Stable GitHub Releases publish the package to npm. Follow the [publishing guide](docs/publishing.md); keep repository manifests at `0.0.0` and let the release workflow derive the published version from the tag.

## History

This package started life inside the trackdraw monorepo at `packages/viewer/` and moved here once it was fully self-contained:

- Phase 1 ([trackdraw#859](https://github.com/dutchdronesquad/trackdraw/issues/859)) proved extraction, finalized the display-metadata allowlist (`src/snapshot/`), and fixed the eager whole-catalog texture preload.
- Phase 2 ([trackdraw#860](https://github.com/dutchdronesquad/trackdraw/issues/860)) added `package.json`, the ESM + static builds, the asset manifest (`src/assets/manifest.ts`), schema-validated snapshots (`src/snapshot/schema.ts`), and the shared snapshot builder's first real callers in the app.
- [trackdraw#870](https://github.com/dutchdronesquad/trackdraw/issues/870) vendored the package's remaining app-internal dependencies (2D/3D catalog rendering, geometry, and shape utilities) into `packages/viewer/src/lib/` and `packages/viewer/src/components/`, so `src/**` had zero remaining imports into the app.
- [trackdraw#871](https://github.com/dutchdronesquad/trackdraw/issues/871) split this directory out into its own repository (`dutchdronesquad/track-sdk`), preserving its git history, with its own CI and a single root `LICENSE` instead of per-file headers.

## Shared contract ownership

See [Shared schema migration](docs/schema-migration.md) for ownership, compatibility and consumer release order. Schema must not import viewer/catalog geometry or rendering libraries. Run `npm run assets:catalog-manifest` when catalog texture references change; package tests inspect every emitted schema import and install schema alone without renderer dependencies or DOM initialization. Keep root and package manifests at `0.0.0` in Git.

## Demo

Run `npm run build:demo` followed by `npm run test:playground` with Chrome installed, or set `CHROME_PATH` to a Chromium executable. To include the Home and Docs snippets locally, first run `npm install --prefix node_modules/.starter-test --ignore-scripts --no-audit --no-fund @trackdraw/viewer@latest @trackdraw/schema@latest vue@3 svelte@5` as CI does. The data guides check both downloads and run the offline examples with external requests blocked. The browser test exercises the JavaScript and React host buttons in 3D, checks subscription cleanup on remount and verifies the 2D fallback. It serves the static portal from disk, switches between Settings and Controls, and runs its generated examples against the built packages with WebGL disabled.

Run `npm run dev:demo` and open `http://localhost:5180`. Set `DEMO_PORT` to use another port. TanStack Start serves the routes in `demo/src/routes`. Vite reloads demo changes. Restart `dev:demo` after changing package code or viewer styles to rebuild the local packages. Commit the generated route tree alongside route changes.

The developer portal starts at `/`. In `/playground`, change the track, view, scene, layers and flight settings. Share the URL or copy JavaScript, HTML, React and JSON examples. Check `/explorer` with the host buttons and timeline, then inspect state and events. Open `/integrations` to compare static files, published copies and live projects. In `/integrations/race-event`, publish the final, edit the source, simulate a timeout and retry. Switch between Management, Backend and Frontend to compare the private draft, simulated Laravel requests and published Inertia props. The browser test switches rounds mid-flight and runs the copied React example with local snapshots. Use `/cms` to save a simulated event, change its source and compare linked and pinned results. CMS data lives in memory until reload. No keys or private data are needed. Open `/docs` for the guides or `/docs/quick-start` for the sample. Press `/` to search locally by section, SDK symbol or alias. When adding a guide, register it in `demo/guides.ts`, add its static route and include the page in the CI build check.

The website showcase at `/showcase` includes a transparent hero track, an event page with switchable qualifying/final tracks and a 2D/3D embed, a framed track briefing with measurement-unit and numbering controls, and an obstacle collection with interactive previews and gate-back colour choices. Offscreen examples unmount their viewers to release WebGL resources. Open `/scenarios` directly for the separate scenario workspace; the showcase links each integration to its code example. Open `/examples` for live integration recipes including Race Line playback, installation and container markup, copyable ESM code, downloadable validated sample snapshots, and offline archive loading. Recipe links retain their selection in the URL. The development page and scenario tools are separate from the showcase. Developer previews and copied examples use `mountTrack`: loading, validation and archive cleanup belong to the package, while host controls use partial `update()` calls and `setSource()`. Examples include initial-load cancellation and error handling for component cleanup.

The public portal uses the shared header and footer in `demo/portal-shell.tsx` and theme variables in `demo/tokens.css`. Check the system theme and an explicit choice after reload at 390 and 1440 px. The menu in `demo/portal-menu.tsx` expands below the header on phones and slides in from the right on tablets. The header stays in place and usable. Demo-only UI components live in `demo/components/ui/` and retain the upstream MIT license; they are not exported by the viewer package. Check Escape, close button, a tap on the page behind the menu, focus containment, focus restoration, link navigation, and reopening after a mobile-to-desktop resize when changing this header.

Choose a scene from Tracks, Items or Edge cases. The scenario page keeps its own navigation. Below 850px the scene list moves into a sheet opened from the scene picker. The page-level 2D/3D switch and Reset overview button only appear when Finetune turns off the viewer's own view switch or reset overlay. Finetune controls framed/transparent presentation, viewer theme independently of the host background, responsive container presets, units, obstacle numbering, viewer controls, camera presets, gate-back colours and custom overlay copy. Compare mounts a second independent viewer with the opposite theme and view. The URL records these settings; Copy clean preview URL hides the demo chrome for screenshots. Hover or focus the bottom-right Back to scenarios button to return.

Import track accepts validated viewer snapshot JSON and `.tdviewer.zip` archives. Imports are local and never uploaded. Snapshot validation and renderer compatibility are checked separately. Archives use their embedded textures; choosing a built-in scene or replacing an import destroys the old viewers before releasing archive URLs. Local imports are not encoded in copied URLs or retained across source reloads. JSON catalog textures normally come from `assets.trackdraw.app`; the built-in generic track requires no catalog requests.

Use Force WebGL unavailable to exercise the 2D fallback, and choose Obstacle catalog with Catalog textures set to missing to inspect failed texture loading. Runtime status reports each viewer's effective mode; container presets are bounded by available space, rather than simulating browser/device dimensions. Verify actual mobile breakpoints and touch interaction separately.

Before changing the demo, run the normal checks and `npm run build:demo`. This creates an unhosted build under `demo/dist/client`; the demo is excluded from both published npm packages. The public demo uses Cloudflare Workers Static Assets; see [Demo deployment](docs/demo-deployment.md). The demo adds no account, API credential or analytics integration.

Browser acceptance checks:

- Switch scenes and views; orbit/zoom and reset the transparent overview on light, dark, gradient and checker backgrounds.
- Resize the host, test phone/tablet containers, and compare independent viewers. Check the real page at a narrow browser viewport too.
- Force WebGL fallback and inspect the effective mode and custom explanation. Restore defaults and confirm 3D returns.
- Import valid JSON and an offline archive, reject malformed/incompatible files, then replace the import or select a fixture. Verify textures and viewer cleanup.
- Reload a configured URL, inspect the clean preview, and use keyboard-only navigation in Finetune (Tab, Shift+Tab and Escape).
