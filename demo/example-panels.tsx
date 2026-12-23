import { HeaderIcon } from "./header-icon";
import { useState, type ReactNode } from "react";
import { CopyButton } from "./portal-viewer";
import "./example-panels.css";

function highlight(code: string) {
  if (code.startsWith("npm ") || code.startsWith("git clone "))
    return code.split(/^(npm|cd)\b/gm).map((token, i) =>
      i % 2 === 0 ? (
        token
      ) : (
        <span key={i} style={{ color: "#c0a6ff" }}>
          {token}
        </span>
      )
    );
  return code
    .split(
      /("[^"\n]*"|'[^'\n]*'|\b(?:return|const|await|npm|false|true|\d+|\w+(?=: ))\b)/g
    )
    .map((token, i) => {
      if (i % 2 === 0) return token;
      const color = /^["']/.test(token)
        ? "#8fe0b4"
        : /^(return|const|await|npm)$/.test(token)
          ? "#c0a6ff"
          : /^(false|true|\d+)$/.test(token)
            ? "#f0a066"
            : "#8cc6f0";
      return (
        <span key={i} style={{ color }}>
          {token}
        </span>
      );
    });
}
export function ExampleCode({
  files,
  copyPrefix = "",
}: {
  files: Record<string, string>;
  copyPrefix?: string;
}) {
  const names = Object.keys(files);
  const [active, set] = useState(names[0]);
  const code = files[active];
  return (
    <CodePanel
      text={(active === "JavaScript" ? copyPrefix : "") + code}
      heading={
        active &&
        (names.length === 1 ? (
          <code>{active}</code>
        ) : (
          names.map((name) => (
            <button
              key={name}
              aria-pressed={name === active}
              onClick={() => set(name)}
            >
              {name}
            </button>
          ))
        ))
      }
    >
      {highlight(code)}
    </CodePanel>
  );
}
export function CodePanel({
  text,
  heading,
  children,
}: {
  text: string;
  heading: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="example-code">
      {heading && (
        <div>
          {heading}
          <CopyButton
            icon={<HeaderIcon name="copy" size={15} />}
            text={text}
            label="Copy"
          />
        </div>
      )}
      <pre>{children}</pre>
    </div>
  );
}
