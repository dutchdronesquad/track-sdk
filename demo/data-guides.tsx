import { useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { FileDown, TriangleAlert, Check } from "lucide-react";
import { github } from "./portal-shell";
import { Code } from "./portal-viewer";
import { Comparison, Next } from "./viewer-guides";
import { downloadFile } from "./examples";
import { harbourArchive } from "./archive-sample";
import { checkFile, checkJson } from "./track-check";
import harbour from "./race-event/harbour.snapshot.json";
import "./data-guides.css";

function Downloads({ both = false }: { both?: boolean }) {
  const ready = useHydrated();
  const [failed, setFailed] = useState(false);
  async function archive() {
    try {
      const bytes = await harbourArchive();
      downloadFile(
        new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
        "harbour.tdviewer.zip"
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="lab-actions">
      {both && (
        <button
          className="lab-button"
          disabled={!ready}
          onClick={() =>
            downloadFile(
              new Blob([JSON.stringify(harbour, null, 2)], {
                type: "application/json",
              }),
              "harbour.snapshot.json"
            )
          }
        >
          <FileDown size={16} />
          Download sample .json
        </button>
      )}
      <button className="lab-button" disabled={!ready} onClick={archive}>
        <FileDown size={16} />
        Download sample .tdviewer.zip
      </button>
      {both && <a href="#check">Try your own file</a>}
      {failed && (
        <span role="alert">Could not build the archive. Try again.</span>
      )}
    </div>
  );
}
const sample = JSON.stringify(harbour, null, 2);
const invalidGate = { ...harbour.design.shapes[0], width: 0 };
const broken = JSON.stringify({
  ...harbour,
  design: {
    ...harbour.design,
    shapes: [invalidGate, ...harbour.design.shapes.slice(1)],
  },
});
const [beforeWidth, afterWidth] = JSON.stringify(invalidGate, null, 2).split(
  '"width": 0'
);
const unsupported = JSON.stringify(
  { ...harbour, schema: "trackdraw.viewer-snapshot.v9" },
  null,
  2
);

function Checker() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState(() => ({
    text: broken,
    result: checkJson(broken),
  }));
  const { text, result } = state;
  function show(value: string) {
    setState({ text: value, result: checkJson(value) });
  }
  async function open(file: File) {
    setBusy(true);
    try {
      setState(await checkFile(file));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="file-check">
      <div className="file-preview">
        <strong>snapshot.json</strong>
        <pre aria-label="Snapshot JSON">
          <code>
            {text === broken ? (
              <>
                {beforeWidth}
                <mark>{'"width": 0'}</mark>
                {afterWidth}
              </>
            ) : (
              text.slice(0, 8000) + (text.length > 8000 ? "…" : "") ||
              "No preview available"
            )}
          </code>
        </pre>
      </div>
      <div>
        <div role="status" className={result.valid ? "valid" : "invalid"}>
          <strong>
            {result.valid ? <Check size={17} /> : <TriangleAlert size={17} />}
            {busy
              ? "Checking…"
              : result.valid
                ? "Ready to view"
                : "First problem"}
          </strong>
          {!busy && (
            <>
              <code>{result.field}</code>
              {result.message}
            </>
          )}
        </div>
        <input
          hidden
          ref={input}
          type="file"
          accept=".json,.zip"
          aria-label="Snapshot or archive"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void open(file);
          }}
        />
        <div className="lab-actions">
          <button
            className="lab-button"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            Open your own file
          </button>
          <button
            className="lab-button"
            disabled={busy}
            onClick={() => show(sample)}
          >
            Restore the sample
          </button>
          <button
            className="lab-button"
            disabled={busy}
            onClick={() => show(unsupported)}
          >
            Wrong version
          </button>
          <button
            className="lab-button"
            disabled={busy}
            onClick={() => show(broken)}
          >
            Invalid width
          </button>
        </div>
        <p>Checked in this tab. Nothing is uploaded or saved.</p>
      </div>
    </div>
  );
}
export function Snapshots() {
  return (
    <>
      <Downloads both />
      <h2 id="load">The files</h2>
      <Comparison
        headers={["File", "What it holds", "Use it for"]}
        rows={[
          [
            "Viewer snapshot (.json)",
            "One read-only track",
            "A website or a data tool",
          ],
          [
            "Offline archive (.tdviewer.zip)",
            "Snapshot and textures",
            "A venue without internet",
          ],
          [
            "Studio project",
            "Editable project data",
            "Reopening in Studio only",
          ],
        ]}
      />
      <p>
        In TrackDraw Studio choose Export → Viewer Snapshot. Keep the ZIP for{" "}
        <a href="/docs/archives">offline viewing</a> or extract snapshot.json.
        The design inside holds the field and shapes. A bare design lacks the
        snapshot’s renderer requirements and asset list.
      </p>
      <p>
        Give <a href="/docs/loading-tracks">mountTrack</a> a readable URL for a
        hosted track, the complete snapshot object if you already have it, or a
        File for a local archive. Publish revisions at distinct URLs to keep old
        results intact.
      </p>
      <h2 id="read">Read a track without a viewer</h2>
      <p>
        Install <code>@trackdraw/schema@1.3.0</code> for data alone. Pass parsed
        JSON to this function. Field dimensions are in metres.
      </p>
      <Code
        value={`import { validateViewerDesignSnapshot } from "@trackdraw/schema";

export function readTrack(json) {
  const snapshot = validateViewerDesignSnapshot(json);
  const { title, field, shapes } = snapshot.design;
  const obstacles = shapes.map(({ id, kind }) => ({ id, kind }));
  return { snapshot, title, field, obstacles };
}`}
      />
      <p>
        For display, install <code>@trackdraw/viewer@1.3.0</code> too. Call{" "}
        <code>assertViewerSnapshotSupported(snapshot)</code> from that package
        before using the design directly. It checks the minimum renderer version
        and required features. <code>mountTrack</code> runs both checks for you.
      </p>
      <h2 id="check">Check a file</h2>
      <p>
        Try a broken gate, restore the sample or choose a JSON or ZIP. The
        preview shows an excerpt. The check reads the whole file.
      </p>
      <Checker />
      <h2 id="update">Three version numbers</h2>
      <Comparison
        headers={["Version", "Example", "What it describes"]}
        rows={[
          ["Package", "1.3.0", "Installed schema or viewer release"],
          [
            "Snapshot format",
            "v1",
            "Portable track structure, including design version 2",
          ],
          ["Presentation", "1", "Saved source and display settings"],
        ]}
      />
      <p>
        A package upgrade can keep the same file format. See the{" "}
        <a href={github + "/blob/main/docs/schema-migration.md"}>
          schema migration guide
        </a>{" "}
        and <a href="/docs/live-or-pinned">presentation example</a>.
      </p>
    </>
  );
}
export function Archives() {
  return (
    <>
      <Downloads />
      <p>
        The fictional Harbour Loop ZIP adds a hurdle with a striped texture to
        the <a href="/docs/snapshots">JSON sample</a>.
      </p>
      <h2 id="show">Show an archive</h2>
      <p>
        Use the <a href="/docs/quick-start">Quick start</a> container and
        stylesheet. Pass a file from a file picker instead of the URL to avoid
        even a local download.
      </p>
      <Code
        value={`import { mountTrack } from "@trackdraw/viewer";

export async function showTrack(source = "./harbour.tdviewer.zip") {
  const viewer = await mountTrack("#track", { source });
  return () => viewer.destroy();
}`}
      />
      <p>
        Call the returned cleanup function when removing the page. The viewer
        frees its temporary texture URLs.
      </p>
      <h2 id="offline">What works without internet</h2>
      <Comparison
        headers={["Part", "Where it is", "What to do"]}
        rows={[
          ["Track", "snapshot.json in the ZIP", "Keep the archive intact"],
          ["Textures", "assets/ in the ZIP", "No artwork server needed"],
          ["Viewer and CSS", "npm package", "Bundle and serve locally"],
          [
            "Page and scripts",
            "Your host",
            "Serve locally or cache for offline use",
          ],
        ]}
      />
      <p>
        Test from a cold start with internet disabled. Include all JS chunks,
        fonts and other page assets. A CDN, a remote track URL and live project
        requests still need a connection. Local files work without a TrackDraw
        login.
      </p>
      <h2 id="make">Make or read one</h2>
      <p>
        With the same 1.3.0 packages, pass an exported snapshot and a function
        that returns approved texture bytes as a Uint8Array. Schema never
        fetches them for you. It updates hashes and the snapshot ID when
        capturing current artwork.
      </p>
      <Code
        value={`import {
  createViewerArchiveWithCurrentAssets,
  readViewerArchive,
  createViewerArchiveAssets
} from "@trackdraw/schema";
import {
  assertViewerSnapshotSupported,
  createTrackDrawViewer
} from "@trackdraw/viewer";

export async function pack(snapshot, readAsset) {
  return createViewerArchiveWithCurrentAssets(snapshot, readAsset);
}

export function preview(container, bytes) {
  const archive = readViewerArchive(bytes);
  assertViewerSnapshotSupported(archive.snapshot);
  const assets = createViewerArchiveAssets(archive);
  try {
    const viewer = createTrackDrawViewer(container, {
      design: archive.snapshot.design,
      assetResolver: assets.assetResolver
    });
    return () => {
      viewer.destroy();
      assets.dispose();
    };
  } catch (error) {
    assets.dispose();
    throw error;
  }
}`}
      />
      <p>
        Use <code>preview</code> for manual control. Keep the object URLs alive
        until the viewer is destroyed. For permanent hosting, serve verified
        files under a local <code>assetsBaseUrl</code>. See the{" "}
        <a
          href={
            github + "/blob/main/docs/integration.md#offline-track-archives"
          }
        >
          integration guide
        </a>
        .
      </p>
      <h2 id="missing">When a texture is missing</h2>
      <p>
        A missing or corrupt texture invalidates the archive. Keep the previous
        track and export a complete ZIP again. A plain snapshot normally loads
        catalog artwork from assets.trackdraw.app. If it cannot load, the
        obstacle can appear without the texture.
      </p>
      <Next
        hint="Check your archive before the event."
        href="/docs/snapshots#check"
        label="Check a file"
      />
    </>
  );
}
