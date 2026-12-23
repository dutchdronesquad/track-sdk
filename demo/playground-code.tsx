import { useLayoutEffect, useRef, useState } from "react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { previewOnly } from "./viewer-settings";
import { CopyButton } from "./portal-viewer";
import { buttonExample, reactSubscription } from "./control-examples";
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
        Only what differs from the default is shown.{" "}
        {preview.length > 0 && (
          <em>
            {preview.join(" and ")} {preview.length === 1 ? "needs" : "need"}{" "}
            the preview build.
          </em>
        )}
      </span>
      {preview.length > 0 && (
        <button
          onClick={() =>
            change({
              autoRotate: undefined,
              showCameraControls: undefined,
              flyThrough: undefined,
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
  narrow,
  options,
  format,
  select,
  change,
}: {
  controls: boolean;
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
      : buttonExample
    : examples[format];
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
          .replace(/\{\s+loop: true\s+\}/g, "{ loop: true }")
      : source;
  useLayoutEffect(() => {
    const pre = panel.current;
    if (!pre) return;
    // Keep imports available above the visible example.
    const anchor = controls
      ? "button.onclick"
      : narrow
        ? "source:"
        : "const viewer";
    const index = current === "JavaScript" ? text.indexOf(anchor) : -1;
    pre.scrollTop =
      index < 0
        ? 0
        : (text.slice(0, index).split("\n").length - 1) *
          parseFloat(getComputedStyle(pre).lineHeight);
    pre.scrollLeft = 0;
  }, [controls, narrow, current, text]);
  return (
    <div className="pg-code">
      {!controls && !narrow && (
        <PreviewNotice options={options} change={change} />
      )}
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
        <CopyButton text={text} label="Copy" />
      </div>
      <pre
        ref={panel}
        className={!controls && options.theme ? "with-theme" : undefined}
      >
        <code>
          {text
            .split(
              /("[^"\n]*"|\/\/[^\n]*|\b(?:const|let|await|function|return|import|from|true|false)\b|\b\w+(?=:)|\b\d+(?:\.\d+)?\b)/g
            )
            .map((token, i) =>
              i % 2 ? (
                <span
                  key={i}
                  className={
                    token.startsWith('"')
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
