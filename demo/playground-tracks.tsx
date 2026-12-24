import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { HeaderIcon } from "./header-icon";
import { playgroundTracks as layouts } from "./portal-model";
import breakwater from "./race-event/breakwater.snapshot.json";
import { checkFile } from "./track-check";
import "./playground-tracks.css";

type Layout = (typeof layouts)[number];
type Problem = { name: string; detail: string };
const samples = [
  ["harbour", "46 × 32 m, outdoor"],
  ["breakwater", "46 × 32 m, outdoor"],
  ["club", "24 × 14 m, indoor"],
  ["no-line", "To test a missing flight"],
  ["technical", ""],
  ["circuit", ""],
];

export function useLocalTrack() {
  const [loaded, setFile] = useState<{ file: File; breakwater: boolean }>();
  const [problem, report] = useState<Problem>();
  const request = useRef(0);
  const clear = useCallback(() => {
    request.current++;
    setFile(undefined);
    report(undefined);
  }, []);
  useEffect(() => {
    // A history restore must not reopen a private file from a cached page.
    window.addEventListener("pagehide", clear);
    return () => {
      window.removeEventListener("pagehide", clear);
      clear();
    };
  }, [clear]);
  async function load(next: File) {
    const id = ++request.current;
    const { result, text } = await checkFile(next);
    if (id !== request.current) return false;
    if (!result.valid) {
      const missing =
        result.field === "design.shapes" &&
        text &&
        JSON.parse(text).design?.shapes === undefined;
      const archive = next.name.toLowerCase().endsWith(".zip");
      report({
        name: next.name,
        detail: missing
          ? "design.shapes is missing. In TrackDraw Studio, choose Export, then Viewer snapshot."
          : result.field +
            ": " +
            result.message +
            (archive
              ? " Export a new offline archive from TrackDraw Studio."
              : " In TrackDraw Studio, choose Export, then Viewer snapshot."),
      });
      return false;
    }
    report(undefined);
    // Only the unchanged sample can use its bundled preview. A filename or a
    // claimed snapshot ID alone cannot identify the contents of a local file.
    const sample =
      !next.name.toLowerCase().endsWith(".zip") &&
      JSON.stringify(JSON.parse(text)) === JSON.stringify(breakwater);
    setFile({ file: next, breakwater: sample });
    return true;
  }
  const alert = problem && (
    <div role="alert" className="pg-problem">
      <HeaderIcon name="warning" size={20} />
      <div>
        <strong>
          {problem.name.toLowerCase().endsWith(".zip")
            ? `${problem.name} could not be opened as an archive.`
            : `${problem.name} is not a viewer snapshot.`}
        </strong>
        <br />
        {`First problem: ${problem.detail} Your previous track is still loaded.`}
      </div>
      <button aria-label="Dismiss" onClick={() => report(undefined)}>
        <HeaderIcon name="dismiss" size={18} />
      </button>
    </div>
  );
  return {
    file: loaded?.file,
    breakwater: loaded?.breakwater,
    load,
    clear,
    alert,
  };
}

export function TrackPicker({
  layout,
  choose,
  local,
  narrow,
}: {
  layout: Layout;
  choose: (next: Layout) => void;
  local: ReturnType<typeof useLocalTrack>;
  narrow: boolean;
}) {
  const [open, toggle] = useState(false);
  const [more, expand] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  function close() {
    toggle(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  async function read(file?: File) {
    if (file && (await local.load(file))) close();
  }
  return (
    <div ref={root} className="pg-track">
      <button
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={"Track: " + (local.file?.name ?? layout.name)}
        onClick={() => toggle(!open)}
      >
        {local.file && <HeaderIcon name="file" size={16} />}
        <span>{local.file?.name ?? layout.name}</span>
        <ChevronDown size={narrow ? 16 : 15} />
      </button>
      {open && (
        <div role="dialog" aria-label="Choose a track" className="pg-picker">
          <div
            className="pg-drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void read(e.dataTransfer.files[0]);
            }}
          >
            <h3>Drop a snapshot or archive here</h3>
            <p title="In TrackDraw Studio, choose Export, then Viewer snapshot or offline archive.">
              JSON or .tdviewer.zip
            </p>
            <span id="pg-export-help" hidden>
              Export a Viewer snapshot or offline archive from TrackDraw Studio.
            </span>
            <input
              hidden
              ref={input}
              type="file"
              accept=".json,.zip"
              onChange={(e) => {
                void read(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              aria-describedby="pg-export-help"
              onClick={() => input.current?.click()}
            >
              Choose a file
            </button>
          </div>
          <div className="pg-private">
            <HeaderIcon name="lock" size={17} />
            <span>
              Your file stays in this browser tab. It is not uploaded, not in
              shared links, and gone after a reload.
            </span>
          </div>
          {narrow && local.alert}
          <div className="pg-samples">
            <button
              aria-expanded={more}
              title="Show additional sample tracks"
              onClick={() => expand(!more)}
            >
              Sample tracks
            </button>
            {samples.slice(0, more ? samples.length : 4).map(([id, detail]) => {
              const item = layouts.find((l) => l.id === id)!;
              return (
                <button
                  key={id}
                  onClick={() => {
                    local.clear();
                    choose(item);
                    close();
                  }}
                >
                  {item.name}
                  {detail && <span>{detail}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {narrow && !open && local.alert}
    </div>
  );
}
