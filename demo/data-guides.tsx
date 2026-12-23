import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Snippet } from "./guide-code";
import { HeaderIcon } from "./header-icon";
import { ReferenceTable } from "./reference-table";
import { FileDown, Check } from "lucide-react";
import { github } from "./portal-shell";
import { Code } from "./portal-viewer";
import { Comparison, Next } from "./viewer-guides";
import { downloadFile } from "./examples";
import { harbourArchive } from "./archive-sample";
import { checkFile, checkJson } from "./track-check";
import harbour from "./race-event/harbour.snapshot.json";
import "./data-guides.css";

function Downloads({ onOpen }: { onOpen?: () => void }) {
  const both = !!onOpen;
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
    <div className={both ? "snapshot-actions" : "lab-actions"}>
      {both && (
        <button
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
          <HeaderIcon name="file" size={16} />
          Download sample .json
        </button>
      )}
      <button
        className={both ? undefined : "lab-button"}
        disabled={!ready}
        onClick={archive}
      >
        {both ? <HeaderIcon name="file" size={16} /> : <FileDown size={16} />}
        {both ? "Download sample .zip" : "Download sample .tdviewer.zip"}
      </button>
      {both && (
        <button className="try-file" disabled={!ready} onClick={onOpen}>
          Try your own file
        </button>
      )}
      {failed && (
        <span role="alert">Could not build the archive. Try again.</span>
      )}
    </div>
  );
}
const sample = JSON.stringify(harbour, null, 2);
const invalidGate = { ...harbour.design.shapes[0], width: -2.6 };
const broken = JSON.stringify({
  ...harbour,
  design: {
    ...harbour.design,
    shapes: [invalidGate, ...harbour.design.shapes.slice(1)],
  },
});
const excerpt = JSON.stringify(
  {
    schema: harbour.schema,
    design: {
      title: harbour.design.title,
      shapes: [{ kind: invalidGate.kind, width: invalidGate.width }],
    },
  },
  null,
  2
);
const unsupported = JSON.stringify(
  { ...harbour, schema: "trackdraw.viewer-snapshot.v9" },
  null,
  2
);

function Checker() {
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
      document.getElementById("check")?.scrollIntoView();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="file-check">
      <div className="file-preview">
        <code>track.json</code>
        {text === broken ? (
          <Snippet code={excerpt} focus={/"width"/} />
        ) : (
          <pre aria-label="Snapshot JSON">
            {text.slice(0, 8000) + (text.length > 8000 ? "…" : "") ||
              "No preview available"}
          </pre>
        )}
      </div>
      <div>
        <div role="status" className={result.valid ? "valid" : "invalid"}>
          <h3>
            {result.valid ? (
              <Check size={19} />
            ) : (
              <HeaderIcon name="warning" size={19} />
            )}
            {busy
              ? "Checking…"
              : result.valid
                ? "Ready to view"
                : text === broken
                  ? "1 problem"
                  : "First problem"}
          </h3>
          {!busy && (
            <>
              <code>{result.field}</code>
              <p>
                {text === broken
                  ? "A gate needs a width above 0."
                  : result.message}
              </p>
            </>
          )}
        </div>
        <input
          hidden
          id="snapshot-file"
          disabled={busy}
          type="file"
          accept=".json,.zip"
          aria-label="Snapshot or archive"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void open(file);
          }}
        />
        <div className="snapshot-actions">
          <button disabled={busy} onClick={() => show(sample)}>
            Restore the sample
          </button>
          <button disabled={busy} onClick={() => show(unsupported)}>
            Wrong version
          </button>
          {text !== broken && (
            <button disabled={busy} onClick={() => show(broken)}>
              Invalid width
            </button>
          )}
        </div>
        <p>Checked in your browser. Nothing is sent.</p>
      </div>
    </div>
  );
}

export function Snapshots() {
  return (
    <>
      <Downloads
        onOpen={() => document.getElementById("snapshot-file")?.click()}
      />
      <ReferenceTable
        id="load"
        headers={["File", "What it holds", "Use it for"]}
        rows={[
          [
            <strong key="json">Viewer snapshot, .json</strong>,
            "One track, read-only",
            "Your website",
          ],
          [
            <strong key="zip">Offline archive, .tdviewer.zip</strong>,
            "The snapshot and its textures",
            "A venue without internet",
          ],
          [
            <strong key="studio">Studio project</strong>,
            "The editable design",
            "TrackDraw Studio only. The viewer rejects it",
          ],
        ]}
      />
      <section>
        <h2 id="read">Read a track without a viewer</h2>
        <Snippet
          heading="Node.js or browser"
          code={`import { validateViewerDesignSnapshot } from "@trackdraw/schema";

const { design } = validateViewerDesignSnapshot(json);

console.log(design.title, design.field.width, design.field.height);
for (const shape of design.shapes) console.log(shape.kind, shape.id);`}
        />
      </section>
      <section>
        <h2 id="check">Check a file</h2>
        <Checker />
      </section>
      <section>
        <h2 id="update">Three version numbers</h2>
        <ReferenceTable
          id="versions-table"
          headers={["Number", "Now", "Changes when"]}
          rows={[
            [
              <strong key="package">Package</strong>,
              <code key="packageVersion">1.3.0</code>,
              "You install a new viewer or schema",
            ],
            [
              <strong key="snapshot">Snapshot format</strong>,
              <code key="format">v1</code>,
              "The track file gets a new shape",
            ],
            [
              <strong key="presentation">Presentation</strong>,
              <code key="version">1</code>,
              "Stored viewer settings get a new shape",
            ],
          ]}
        />
      </section>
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
