import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Download } from "lucide-react";
import { downloadSample, sampleSnapshot } from "./examples";
import {
  layouts,
  startingOptions,
  narrowCamera,
  wideCamera,
  readPlayground,
  playgroundPath,
  snippets,
} from "./portal-model";
import { Code, Screen, CopyButton, useViewer } from "./portal-viewer";
import { LayoutPicker, Settings, useNarrow } from "./portal-settings";
export function Playground() {
  const [initial] = useState(() => readPlayground(location.search));
  const [layout, choose] = useState(initial.layout);
  const [options, set] = useState(initial.options);
  const [format, select] =
    useState<keyof ReturnType<typeof snippets>>("JavaScript");
  const [phone, resize] = useState(
    () => new URLSearchParams(location.search).get("width") === "mobile"
  );
  const [invalid, warn] = useState(initial.invalid);
  const [revision, reset] = useState(0);
  const narrow = useNarrow();
  const display = useMemo(
    () => ({
      ...options,
      camera3D:
        options.camera3D ?? (phone || narrow ? narrowCamera : wideCamera),
    }),
    [options, phone, narrow]
  );
  const path =
    playgroundPath(layout.id, options) + (phone ? "&width=mobile" : "");
  useEffect(() => {
    history.replaceState(null, "", path);
  }, [path]);
  const source = useMemo(() => sampleSnapshot(layout.design), [layout]);
  const settings = useMemo(() => ({ ...display, source }), [source, display]);
  const viewer = useViewer(settings, false, revision);
  const code = snippets(display);
  return (
    <main className="portal-width lab-main">
      <header>
        <h1>Viewer playground</h1>
        <a href="/explorer">API explorer →</a>
        <div className="lab-actions">
          <button
            className="lab-button"
            onClick={() => {
              choose(layouts[0]);
              set(startingOptions);
              reset((n) => n + 1);
              warn(false);
              resize(false);
            }}
          >
            <RotateCcw size={15} /> Reset
          </button>
          <CopyButton label="Copy link" text={location.origin + path} />
        </div>
      </header>
      {invalid && (
        <p role="alert">
          This link had invalid options. Showing the default settings.
        </p>
      )}
      <div className="lab-layout">
        <aside className="lab-form">
          <LayoutPicker layout={layout} choose={choose} />
          <Settings
            options={options}
            change={(patch) => set({ ...options, ...patch })}
          />
        </aside>
        <div className="lab-output">
          <div className="lab-between">
            <strong>Live preview</strong>
            <div className="lab-tabs">
              {["Full width", "Mobile"].map((item, i) => (
                <button
                  key={item}
                  aria-pressed={phone === !!i}
                  onClick={() => resize(!!i)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className={phone ? "phone-preview" : ""}>
            <Screen
              host={viewer.host}
              error={viewer.error}
              state={viewer.state}
            />
          </div>
          <div className="lab-between">
            <h2>Integration code</h2>
            <button
              className="lab-button"
              onClick={() => downloadSample(layout.design)}
            >
              <Download size={15} /> Sample JSON
            </button>
          </div>
          <div className="lab-tabs">
            {(Object.keys(code) as (keyof typeof code)[]).map((k) => (
              <button
                key={k}
                aria-pressed={format === k}
                onClick={() => select(k)}
              >
                {k}
              </button>
            ))}
          </div>
          <p>
            {format === "JSON"
              ? "Use these display options in a CMS presentation record."
              : "Serve track.snapshot.json next to your page. The preview buttons only change your current session."}
          </p>
          <Code value={code[format]} />
        </div>
      </div>
    </main>
  );
}
