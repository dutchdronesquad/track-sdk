import { Fragment, type ReactNode } from "react";
import { CodePanel } from "./example-panels";
function highlight(line: string) {
  return line
    .split(
      /(\/\/.*|"[^"]*"|'[^']*'|`[^`]*`|-\d+(?:\.\d+)?|--(?:template)?|\b(?:npm|cd|import|from|export|function|(?<!-)for|of|const|new|catch|if|return|await|let|null|false|throw|try|async|(?<![@.])\d+(?:\.\d+)?(?!\.)|\w+(?= ?: ))\b)/g
    )
    .map((token, i, parts) => {
      if (i % 2 === 0) return token;
      const kind = token.startsWith("//")
        ? "comment"
        : /^["'`]/.test(token)
          ? parts[i + 1]?.match(/^ ?: /)
            ? "property"
            : "string"
          : token.startsWith("--") ||
              /^(source|signal|initialView|scene3D|height|url|position|target|camera3D|phoneCamera|presentation|showResetControl|showRaceLineCurtain|showViewControls|flyThrough|showControls|viewer|snapshot|revision|snapshotId|publishedAt|version|type|options)$/.test(
                token
              )
            ? "property"
            : /^(null|false|-?\d+(?:\.\d+)?)$/.test(token)
              ? "number"
              : "keyword";
      return (
        <span key={i} style={{ color: "var(--td-code-" + kind + ")" }}>
          {token}
        </span>
      );
    });
}
export function Snippet({
  heading,
  focus,
  code,
  display = code,
}: {
  heading?: ReactNode;
  focus?: RegExp;
  code: string;
  display?: string;
}) {
  const lines = display.split("\n");
  return (
    <CodePanel
      text={code}
      heading={typeof heading === "string" ? <code>{heading}</code> : heading}
    >
      {lines.map((line, i) => {
        return (
          <Fragment key={i}>
            <span className={focus?.test(line) ? "focus-line" : undefined}>
              {heading === "HTTP" ? line : highlight(line)}
            </span>
            {i < lines.length - 1 ? "\n" : ""}
          </Fragment>
        );
      })}
    </CodePanel>
  );
}
