import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Snippet } from "./guide-code";
import { npmVersion } from "./npm-version";
import { HeaderIcon } from "./header-icon";
import { ReferenceTable } from "./reference-table";
import { Check } from "lucide-react";
import { LocalTrack } from "./track-guides";
import { downloadFile } from "./examples";
import { apexCircuitArchive } from "./archive-sample";
import { checkFile, checkJson } from "./track-check";
import apexCircuit from "./race-event/apex-circuit.snapshot.json";
import "./data-guides.css";

function Downloads({ onOpen }: { onOpen?: () => void }) {
  const both = !!onOpen;
  const ready = useHydrated();
  const [failed, setFailed] = useState(false);
  async function archive() {
    try {
      const bytes = await apexCircuitArchive();
      downloadFile(
        new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
        "apex-circuit.tdviewer.zip"
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="snapshot-actions">
      {both && (
        <button
          disabled={!ready}
          onClick={() =>
            downloadFile(
              new Blob([JSON.stringify(apexCircuit, null, 2)], {
                type: "application/json",
              }),
              "apex-circuit.snapshot.json"
            )
          }
        >
          <HeaderIcon name="file" size={16} />
          Download sample .json
        </button>
      )}
      <button disabled={!ready} onClick={archive}>
        <HeaderIcon name="file" size={16} />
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
const sample = JSON.stringify(apexCircuit, null, 2);
const invalidGate = { ...apexCircuit.design.shapes[0], width: -2.6 };
const broken = JSON.stringify({
  ...apexCircuit,
  design: {
    ...apexCircuit.design,
    shapes: [invalidGate, ...apexCircuit.design.shapes.slice(1)],
  },
});
const excerpt = JSON.stringify(
  {
    schema: apexCircuit.schema,
    design: {
      title: apexCircuit.design.title,
      shapes: [{ kind: invalidGate.kind, width: invalidGate.width }],
    },
  },
  null,
  2
);
const unsupported = JSON.stringify(
  { ...apexCircuit, schema: "trackdraw.viewer-snapshot.v9" },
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
              <code key="packageVersion">{npmVersion}</code>,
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
const archiveModule = `import { mountTrack } from "@trackdraw/viewer";

export async function showTrack(source = "./apex-circuit.tdviewer.zip") {
  const viewer = await mountTrack("#track", { source });
  return () => viewer.destroy();
}

import {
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
}`;
const inArchive = (
  <span className="in-archive">
    <HeaderIcon name="check" size={16} />
    In the archive
  </span>
);
export function Archives() {
  return (
    <>
      <Downloads />
      <h2 id="show">Show an archive</h2>
      <Snippet
        code={`await mountTrack("#track", { source: "/final.tdviewer.zip" });

// Or a file the visitor picked
input.onchange = () => viewer.setSource(input.files[0]);`}
      />
      <p>The viewer frees the textures when you call destroy().</p>
      <section>
        <h2 id="offline">What works without internet</h2>
        <ReferenceTable
          id="offline-table"
          headers={["Part", "Where it is", "What to do"]}
          rows={[
            [<strong key="track">Track</strong>, inArchive, "Nothing"],
            [<strong key="textures">Textures</strong>, inArchive, "Nothing"],
            [
              <strong key="script">Viewer script and stylesheet</strong>,
              "In the npm package",
              "Serve them from your own site",
            ],
            [
              <strong key="page">Your page</strong>,
              "On your server or laptop",
              "Open it once before you leave",
            ],
          ]}
        />
      </section>
      <section>
        <h2 id="make">Make or read one</h2>
        <p>The schema package does this in Node.js and in the browser.</p>
        <Snippet
          heading="archive.ts"
          code={archiveModule}
          display={`import {
  createViewerArchiveWithCurrentAssets,
  readViewerArchive,
} from "@trackdraw/schema";

// You decide where the textures come from. Nothing is fetched for you.
const bytes = await createViewerArchiveWithCurrentAssets(
  snapshot,
  async (asset) => new Uint8Array(await readFile(\`./textures\${asset.path}\`))
);

const { snapshot: copy, assets } = readViewerArchive(bytes);`}
        />
      </section>
      <section>
        <h2 id="missing">When a texture is missing</h2>
        <p>
          An incomplete archive is refused as a whole. The error names the
          missing file. With a plain snapshot the obstacle is still drawn, in
          one colour.
        </p>
      </section>
      <LocalTrack hint="Check your archive before the event. It stays in your browser." />
    </>
  );
}
