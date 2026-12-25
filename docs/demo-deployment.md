# Viewer demo deployment

The demo is a static developer portal for TrackDraw. The CMS and race event examples simulate project edits in browser memory and never connect to a private API. It includes a transparent hero, a fictional event with switchable qualifying/final layouts, a track briefing, obstacle previews, developer recipes and separate scenario tools. Labels identify the site as a demo and its tracks/events as samples. Examples follow this repository's source. Install commands use the latest version on npm.

Public demo: [TrackDraw Viewer demo](https://developers.trackdraw.app/).

## Build and preview

Run `npm ci`, then `npm run build:demo`. Production output lives in `demo/dist/client`, is minified and excludes source maps, development reload code and npm package contents. It is rebuilt from scratch to avoid deploying stale chunks. The demo remains outside the published packages.

Run `npm run preview:demo` to build and serve through Wrangler's local Static Assets runtime. Check `/`, `/examples?recipe=controls`, `/examples?recipe=fallback` and `/scenarios`. The static build emits explicit HTML entry points for `/`, `/playground`, `/explorer`, `/integrations`, `/integrations/race-event`, `/cms`, `/docs`, each guide under `/docs/`, `/showcase`, `/examples` and `/scenarios`. Query parameters select recipes and scenario settings. No server-side application or SPA path fallback is needed. Unknown paths return HTTP 404 with the prerendered `404.html` page at the original address. Stable entry files revalidate through the deployed `_headers` file. Content-hashed lazy chunks live under `assets/` and use one-year immutable browser caching, so repeat visits avoid revalidating the large rendering bundles. Keep HTML and the favicon outside that immutable rule. The Worker handles redirects before passing other requests to Static Assets.

## Pull request previews

Connect this repository to a Vercel project using the GitHub integration, the repository root and Node.js 24. Leave build overrides disabled and keep credentials out of the preview environment. The root `vercel.json` builds the portal with TanStack Start and serves only the prerendered client directory. The server bundle stays in the build environment.

Vercel posts a preview link on connected pull requests. Branch pushes can also create previews. Automatic Vercel deployments from `main` are disabled. Cloudflare serves production. Check a deep link such as `/examples?recipe=controls` on the preview and verify that an unknown path returns 404.

## Publish

The dedicated Worker is `trackdraw-developers`, configured in `wrangler.demo.jsonc`. The Worker only needs its static assets binding. Catalog artwork is requested from the public asset service. Imported tracks remain local to the user's browser.

Authenticate Wrangler with the intended Cloudflare account and run `npm run deploy:demo`. With multiple accounts, explicitly set `CLOUDFLARE_ACCOUNT_ID`. The demo is served at `https://developers.trackdraw.app/`, configured as a Worker Custom Domain in `wrangler.demo.jsonc`. Both `workers_dev` and `preview_urls` are explicitly disabled so deployments keep the production and version-specific `workers.dev` URLs disabled. Verify the custom hostname after deployment; disabling these URLs only in the Cloudflare dashboard does not persist if Wrangler configuration enables them again.

Before changing Studio links, check HTTPS on both domains and confirm that `https://viewer.trackdraw.app/develop?recipe=controls` redirects directly to `https://developers.trackdraw.app/examples?recipe=controls`. Check an old download link and a Docs anchor too.

After publishing, verify the demo identity, qualifying/final switching, 2D/3D controls, developer snippets, sample downloads, catalog textures, fallback, narrow layout and response headers. Check real touch-device interaction separately before declaring touch acceptance.

## GitHub deployment

`.github/workflows/demo.yml` deploys through the GitHub environment `cf-demo` and can run manually with `workflow_dispatch`. Configure repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` for the intended account, using the [Edit Cloudflare Workers API token template](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) scoped to the intended account and the `trackdraw.app` zone. Never copy a local OAuth credential into CI. Environment protection rules can gate publishing independently of package releases.

Pushes to `main` publish automatically through `cf-demo`, and so does every successful `Publish to npm` run. The site reads its npm version at build time from the npm registry, or from `TRACKDRAW_VERSION` when set, so a release needs no version edits in `demo/`. Configure its deployment credentials before merging the demo workflow. Deployments run typecheck, lint and tests before building; concurrent publishes are serialized. Pull requests validate the minified site and Wrangler dry-run but do not publish.

The GitHub environment is a deployment/credential boundary. The Cloudflare target remains the dedicated `trackdraw-developers` Worker in `wrangler.demo.jsonc`; no additional Wrangler environment is required for this single demo target. `developers.trackdraw.app` is the primary custom hostname. Keep `viewer.trackdraw.app` attached to the same Worker for permanent redirects. Both hosts map `/develop` directly to `/examples`. Other legacy paths and query strings stay intact. Browsers carry fragments across the redirect.

The demo is independently deployable from a reviewed branch. Merging the demo PR and publishing an npm release are separate actions. If this PR is stacked on the transparent-presentation PR, merge that dependency first and retarget the demo PR to `main`.

## Hosting reference

- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Wrangler asset configuration](https://developers.cloudflare.com/workers/wrangler/configuration/#assets)
- [GitHub Actions deployment](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
