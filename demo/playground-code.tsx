import { useLayoutEffect, useRef, useState } from "react";
import type { PresentationOptions } from "@trackdraw/schema/presentation";
import { CopyButton } from "./portal-viewer";
import { buttonExample, reactSubscription } from "./control-examples";
import { HeaderIcon } from "./header-icon";
import { npmVersion } from "./npm-version";
import { Events, type Viewer } from "./portal-explorer";
import { formatOptions, settingLines, snippets } from "./portal-model";

export type Format = keyof ReturnType<typeof snippets>;
const formats: Format[] = ["JavaScript", "React", "HTML", "JSON"];
const examples = {
  JavaScript: buttonExample,
  React:
    'import { useCallback, useSyncExternalStore } from "react";\n' +
    reactSubscription,
};

function Tabs<T extends string>({
  names,
  current,
  select,
  narrow,
  children,
}: {
  names: readonly T[];
  current: T;
  select: (name: T) => void;
  narrow: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pg-formats">
      {names.map((name) => (
        <button
          key={name}
          aria-label={name}
          aria-pressed={current === name}
          onClick={() => select(name)}
        >
          {narrow && name === "JavaScript" ? "JS" : name}
        </button>
      ))}
      {children}
    </div>
  );
}
function Copy({ text, label }: { text: string; label?: string }) {
  return (
    <CopyButton
      icon={<HeaderIcon name="copy" size={15} />}
      text={text}
      label={label ?? "Copy"}
    />
  );
}
const keywords = /^(const|let|await|function|return|import|from)$/;
function tokenClass(token: string) {
  if (token.startsWith('"')) return "literal";
  if (token.startsWith("//")) return "comment";
  if (/^\d|^(true|false)$/.test(token)) return "number";
  return keywords.test(token) ? "keyword" : "property";
}
function Source({
  text,
  setting,
  anchor,
}: {
  text: string;
  /** Option whose lines are marked. */
  setting?: string;
  /** First line to show. Everything above it stays available by scrolling. */
  anchor?: string;
}) {
  const panel = useRef<HTMLPreElement>(null);
  const [from, to] = settingLines(text, setting);
  const lines = text.split("\n");
  const start = anchor
    ? lines.findIndex((line) => line.startsWith(anchor))
    : -1;
  useLayoutEffect(() => {
    const pre = panel.current;
    if (!pre) return;
    const height = parseFloat(getComputedStyle(pre).lineHeight);
    const rows = Math.floor(pre.clientHeight / height) - 1;
    const first = Math.max(0, start);
    // Keep the first line in place unless the marked setting falls below it.
    const top = to < first + rows ? first : Math.min(from, to - rows + 1);
    pre.scrollTop = top * height;
    pre.scrollLeft = 0;
  }, [text, from, to, start]);
  return (
    <pre ref={panel}>
      <code>
        {lines.map((line, n) => (
          <span key={n} className={n >= from && n <= to ? "changed" : ""}>
            {line
              .split(
                /("(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|\b(?:const|let|await|function|return|import|from|true|false)\b|\b\w+(?=:)|\b\d+(?:\.\d+)?\b)/g
              )
              .map((token, i) =>
                i % 2 ? (
                  <span key={i} className={tokenClass(token)}>
                    {token}
                  </span>
                ) : (
                  token
                )
              )}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}

/** Code for the current settings. */
export function PlaygroundCode({
  source,
  local,
  narrow,
  options,
  format,
  select,
  setting,
}: {
  source: string;
  local: boolean;
  narrow: boolean;
  options: PresentationOptions;
  format: Format;
  select: (value: Format) => void;
  setting?: string;
}) {
  const code = snippets(options)[format].replaceAll(
    "./track.snapshot.json",
    source
  );
  const text = format === "JSON" ? code : formatOptions(code);
  const install = "npm install @trackdraw/viewer@" + npmVersion;
  return (
    <div className="pg-code">
      <Tabs names={formats} current={format} select={select} narrow={narrow}>
        <Copy text={text} />
      </Tabs>
      <Source
        text={text}
        setting={setting}
        anchor={format === "JavaScript" ? "const viewer" : undefined}
      />
      {local && (
        <p className="pg-host">
          Host the file on your own site, then replace the path. The file name
          is left out of the copied code.
        </p>
      )}
      <div className="pg-install">
        <code>{install}</code>
        <Copy text={install} label="Copy install command" />
      </div>
    </div>
  );
}

/** Event log and button examples for the Controls tab. */
export function ControlsCode({
  viewer,
  narrow,
}: {
  viewer: Viewer;
  narrow: boolean;
}) {
  const [tab, open] = useState<"Events" | keyof typeof examples>("Events");
  return (
    <div className="pg-code">
      <Tabs
        names={["Events", "JavaScript", "React"] as const}
        current={tab}
        select={open}
        narrow={narrow}
      >
        {tab === "Events" ? (
          <button onClick={viewer.clear}>Clear</button>
        ) : (
          <Copy text={examples[tab]} />
        )}
      </Tabs>
      {tab === "Events" ? (
        <Events viewer={viewer} />
      ) : (
        <Source text={examples[tab]} />
      )}
    </div>
  );
}
