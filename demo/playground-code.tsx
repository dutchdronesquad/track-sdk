import { useLayoutEffect, useRef, useState } from "react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { previewOnly } from "./viewer-settings";
import { CopyButton } from "./portal-viewer";
import { buttonExample, commands, reactSubscription } from "./control-examples";
import { HeaderIcon } from "./header-icon";
import { snippets } from "./portal-model";

export function PreviewNotice({
  options,
  change,
}: {
  options: PresentationOptions;
  change: (patch: PresentationOptions) => void;
}) {
  const preview = (
    Object.keys(options) as (keyof PresentationOptions)[]
  ).filter((key) => options[key] !== undefined && previewOnly(key));
  return (
    <div className="pg-notice">
      <span>
        {"Only what differs from the default is shown. "}
        {preview.length > 0 && (
          <em>
            {`${preview.join(" and ")} ${preview.length === 1 ? "needs" : "need"} the preview build.`}
          </em>
        )}
      </span>
      {preview.length > 0 && (
        <button
          onClick={() =>
            change({
              camera: undefined,
              controls: undefined,
              scenes: undefined,
              flight: undefined,
            })
          }
        >
          Use npm 1.3.0 only
        </button>
      )}
    </div>
  );
}

export function PlaygroundCode({
  controls,
  local,
  initial,
  narrow,
  options,
  format,
  select,
  change,
}: {
  controls: boolean;
  local?: File;
  initial: boolean;
  narrow: boolean;
  options: PresentationOptions;
  format: keyof ReturnType<typeof snippets>;
  select: (value: keyof ReturnType<typeof snippets>) => void;
  change: (patch: PresentationOptions) => void;
}) {
  const [language, setLanguage] = useState<"JavaScript" | "React">(
    "JavaScript"
  );
  const current = controls ? language : format;
  const examples = snippets(options);
  const source = controls
    ? language === "React"
      ? 'import { useCallback, useSyncExternalStore } from "react";\n' +
        reactSubscription
      : initial
        ? commands
        : buttonExample
    : examples[format].replaceAll(
        "./track.snapshot.json",
        local
          ? local.name.toLowerCase().endsWith(".zip")
            ? "/path/to/your-track.tdviewer.zip"
            : "/path/to/your-track.snapshot.json"
          : initial
            ? "/harbour.snapshot.json"
            : "./track.snapshot.json"
      );
  const panel = useRef<HTMLPreElement>(null);
  const text =
    current === "JavaScript" && !controls
      ? source
          .replace(/^(\s*)"([a-zA-Z0-9]+)":/gm, "$1$2:")
          .replace(
            /\[\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\s*\]/g,
            "[$1, $2, $3]"
          )
          .replace(/\{\s+(position: .*),\s+(target: .*)\s+\}/g, "{ $1, $2 }")
          .replace(
            /controls: \[([^\]]+)\]/g,
            (_, names: string) =>
              "controls: [" + names.trim().replace(/,\s+/g, ", ") + "]"
          )
          .replace(/\{\s+loop: true\s+\}/g, "{ loop: true }")
      : source;
  const compact = current === "JavaScript" && initial && !controls;
  const lines = text.split("\n");
  const excerpt = compact
    ? lines.filter((line) =>
        /^(const viewer|  (source|initialView|scene3D|theme|camera3D|show3DAxes|controls|flight):|\}\);)/.test(
          line
        )
      )
    : [];
  if (compact) {
    const camera = excerpt.findIndex((line) => line.includes("camera3D:"));
    if (camera >= 0)
      excerpt.splice(
        excerpt.findIndex((line) => line.includes("show3DAxes:")),
        0,
        ...excerpt.splice(camera, 1)
      );
  }
  const visible = compact
    ? excerpt
        .filter(
          (line) =>
            (!narrow && !local) ||
            /^  (source|initialView|scene3D|flight):/.test(line) ||
            (!narrow && !line.startsWith(" "))
        )
        .map((line) => {
          const complete =
            line.startsWith("  ") && !line.endsWith(",") ? line + "," : line;
          if (narrow) return complete.trim();
          if (local && line.includes("source:"))
            return complete + " // your own URL";
          if (local && line.includes("flight:"))
            return complete + " // preview build";
          return complete;
        })
        .join("\n")
    : controls && initial && narrow && current === "JavaScript"
      ? commands.split(" //")[0].replace('=== "flight"', '===\n    "flight"')
      : text;
  useLayoutEffect(() => {
    const pre = panel.current;
    if (!pre) return;
    // Keep imports available above the visible example.
    const anchor = controls
      ? "button.onclick"
      : narrow
        ? "source:"
        : "const viewer";
    const index =
      !compact && current === "JavaScript" ? text.indexOf(anchor) : -1;
    pre.scrollTop =
      index < 0
        ? 0
        : (text.slice(0, index).split("\n").length - 1) *
          parseFloat(getComputedStyle(pre).lineHeight);
    pre.scrollLeft = 0;
  }, [compact, controls, narrow, current, text]);
  return (
    <div className="pg-code">
      {!controls &&
        (!narrow || local) &&
        (local ? (
          <div className="pg-notice pg-host">
            Host the file on your own site, then replace the path. The file name
            is left out of the copied code.
          </div>
        ) : (
          <PreviewNotice options={options} change={change} />
        ))}
      <div className="pg-formats">
        {(Object.keys(examples) as (keyof typeof examples)[]).map((key) => {
          if (controls && key !== "JavaScript" && key !== "React") return null;
          return (
            <button
              key={key}
              aria-label={key}
              aria-pressed={current === key}
              onClick={() =>
                controls && (key === "JavaScript" || key === "React")
                  ? setLanguage(key)
                  : select(key)
              }
            >
              {narrow && key === "JavaScript" ? "JS" : key}
            </button>
          );
        })}
        <CopyButton
          icon={<HeaderIcon name="copy" size={15} />}
          text={
            controls && initial && current === "JavaScript"
              ? 'const play = document.createElement("button");\ndocument.querySelector("#track").after(play);\n' +
                text
              : text
          }
          label="Copy"
        />
      </div>
      <pre
        ref={panel}
        className={!controls && options.theme ? "with-theme" : undefined}
      >
        <code>
          {visible
            .split(
              /("[^"\n]*"|\/\/[^\n]*|\b(?:const|let|await|function|return|import|from|true|false)\b|\b\w+(?=:)|\b\d+(?:\.\d+)?\b)/g
            )
            .map((token, i) =>
              i % 2 ? (
                <span
                  key={i}
                  className={
                    token === '"Pause"'
                      ? "property"
                      : token.startsWith('"')
                        ? "literal"
                        : token.startsWith("//")
                          ? "comment"
                          : /^\d|^(true|false)$/.test(token)
                            ? "number"
                            : /^(const|let|await|function|return|import|from)$/.test(
                                  token
                                )
                              ? "keyword"
                              : "property"
                  }
                >
                  {token}
                </span>
              ) : (
                token
              )
            )}
        </code>
      </pre>
    </div>
  );
}
