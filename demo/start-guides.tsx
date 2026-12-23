import { useDarkTheme } from "./use-dark-theme";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useHydrated } from "@tanstack/react-router";
import sampleTrack from "./assets/portal/qs-light.webp";
import harbour from "./race-event/harbour.snapshot.json";
import { downloadFile } from "./examples";
import { CodePanel } from "./example-panels";
import { HeaderIcon } from "./header-icon";
import { guides } from "./guides";
import { playgroundPath } from "./portal-model";
import { useNarrow } from "./portal-settings";

const terminal = `npm create vite@latest my-track -- --template vanilla-ts
cd my-track
npm install @trackdraw/viewer@1.3.0`;
const html = `<div id="track" style="height: 480px"></div>
<script type="module" src="/src/main.ts"></script>`;
const mainScript = (
  scene: "daylight" | "hall"
) => `import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

await mountTrack("#track", {
  source: "/harbour.snapshot.json",
  initialView: "3d",
  scene3D: "${scene}",
});`;
const reactComponent = `import { useEffect, useRef } from "react";
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

export function Track({ source }: { source: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const abort = new AbortController();
    const mounted = mountTrack(host.current!, {
      source,
      signal: abort.signal,
      initialView: "3d",
    }).catch((error) => {
      if (!abort.signal.aborted) console.error(error);
    });

    return () => {
      abort.abort();
      mounted.then((viewer) => viewer?.destroy());
    };
  }, [source]);

  return <div ref={host} style={{ height: 480 }} />;
}`;
const lazy = `const mounted = import("@trackdraw/viewer").then(({ mountTrack }) =>
  mountTrack(host.current!, { source, signal: abort.signal })
);`;
const standalone = `<link rel="stylesheet" href="/vendor/trackdraw-viewer.css">
<div id="track" style="height: 480px"></div>

<script src="/vendor/trackdraw-viewer.global.js"></script>
<script type="module">
  const viewer = await TrackDrawViewer.mountTrack("#track", {
    source: "/harbour.snapshot.json",
    initialView: "3d",
  });
</script>`;
const mountBody = `const abort = new AbortController();
  const pending = mountTrack(host, {
    source: "/harbour.snapshot.json",
    initialView: "3d",
    signal: abort.signal
  }).catch(error => {
    if (!abort.signal.aborted) console.error(error);
  });
  return () => {
    abort.abort();
    pending.then(viewer => viewer?.destroy());
  };`;
const imports =
  'import { mountTrack } from "@trackdraw/viewer";\nimport "@trackdraw/viewer/static/trackdraw-viewer.css";';
const examples: Record<string, string> = {
  react: reactComponent,
  vue: `<script setup>
import { ref, onMounted, onUnmounted } from "vue";
${imports}
const element = ref(null);
let cleanup;
function start(host) {
  ${mountBody}
}
onMounted(() => { cleanup = start(element.value); });
onUnmounted(() => cleanup?.());
</script>

<template>
  <div ref="element" style="height: 480px"></div>
</template>`,
  svelte: `<script>
import { onMount } from "svelte";
${imports}
let host;
onMount(() => {
  ${mountBody}
});
</script>

<div bind:this={host} style="height: 480px"></div>`,
  javascript: mainScript("daylight"),
};

function highlight(line: string) {
  return line
    .split(
      /("[^"]*"|--(?:template)?|\b(?:npm|cd|import|from|export|function|const|new|catch|if|return|await|let|null|480|\w+(?=: ))\b)/g
    )
    .map((token, i) => {
      if (i % 2 === 0) return token;
      const kind = token.startsWith('"')
        ? "string"
        : token.startsWith("--") ||
            /^(source|signal|initialView|scene3D|height)$/.test(token)
          ? "property"
          : /^(null|\d+)$/.test(token)
            ? "number"
            : "keyword";
      return (
        <span key={i} style={{ color: "var(--td-code-" + kind + ")" }}>
          {token}
        </span>
      );
    });
}
function Snippet({
  heading,
  code,
  display = code,
}: {
  heading: ReactNode;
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
        const focus =
          code === reactComponent &&
          /const abort|abort\.abort|mounted\.then/.test(line);
        return (
          <Fragment key={i}>
            <span className={focus ? "focus-line" : undefined}>
              {highlight(line)}
            </span>
            {i < lines.length - 1 ? "\n" : ""}
          </Fragment>
        );
      })}
    </CodePanel>
  );
}
function Step({ index, children }: { index: number; children: ReactNode }) {
  const [id, label] = guides["quick-start"].sections[index];
  return (
    <li>
      <h2 id={id}>
        <span>{index + 1}</span>
        {label}
      </h2>
      {children}
    </li>
  );
}
export function QuickStart() {
  const scene = useDarkTheme() ? "hall" : "daylight";
  const main = mainScript(scene);
  const narrow = useNarrow();
  const phone = useHydrated() && narrow;
  return (
    <div className="quick-start">
      <ol className="steps">
        <Step index={0}>
          <Snippet
            heading="Terminal"
            code={terminal}
            display={
              phone
                ? terminal.replace(" my-track", " \\\n  my-track")
                : terminal
            }
          />
        </Step>
        <Step index={1}>
          <p>
            Save the sample in the <code>public</code> folder. Later you replace
            it with your own export from TrackDraw Studio.
          </p>
          <button
            type="button"
            className="download-track"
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
            Download harbour.snapshot.json
          </button>
        </Step>
        <Step index={2}>
          <Snippet
            heading="index.html"
            code={html}
            display={
              phone
                ? html
                    .replace(" style=", "\n  style=")
                    .replace(" src=", "\n  src=")
                : html
            }
          />
          <Snippet
            heading="src/main.ts"
            code={main}
            display={
              phone
                ? main
                    .replace(" from ", "\n  from ")
                    .replace("static/", "static/\n  ")
                : main
            }
          />
        </Step>
        <Step index={3}>
          <Snippet heading="Terminal" code="npm run dev" />
        </Step>
      </ol>
      <div className="quick-result">
        <h3>You should see this</h3>
        <div className="quick-picture">
          <img src={sampleTrack} alt="Harbour Loop in the TrackDraw viewer" />
        </div>
        <p>
          Nothing there? Check that the file opens in your browser and that the
          element has a height.
        </p>
        <a href="/docs/troubleshooting#blank">More causes</a>
        <h3>Next</h3>
        <a
          href={playgroundPath("harbour", {
            initialView: "3d",
            scene3D: scene,
          })}
        >
          Change it in the Playground
        </a>
        <a href="/docs/frameworks">Use it in React, Vue or Svelte</a>
        <a href="/docs/backend">Fetch tracks from your server</a>
      </div>
    </div>
  );
}

export function Frameworks() {
  const [selected, setSelected] = useState("react");
  useEffect(() => {
    function sync() {
      const id = location.hash.slice(1);
      if (Object.hasOwn(examples, id)) setSelected(id);
      else if (!id) setSelected("react");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <>
      <div id="component">
        <Snippet
          code={examples[selected]}
          heading={guides.frameworks.sections
            .filter(
              ([id]) =>
                Object.hasOwn(examples, id) &&
                (id !== "javascript" || selected === id)
            )
            .map(([id, title]) => (
              <button
                type="button"
                id={id}
                key={id}
                aria-pressed={selected === id}
                onClick={() => {
                  if (location.hash !== "#" + id)
                    history.pushState(null, "", "#" + id);
                  setSelected(id);
                }}
              >
                {title}
              </button>
            ))}
        />
      </div>
      <section>
        <h2 id="server">Server rendering</h2>
        <p>
          The viewer needs a browser. In Next.js, TanStack Start or Inertia the
          component above is safe, because effects only run in the browser.
          Import the package on demand to keep it out of the first load.
        </p>
        <Snippet heading="Inside the effect" code={lazy} />
      </section>
      <section>
        <h2 id="html">Without a bundler</h2>
        <p>
          Copy two files from{" "}
          <code>node_modules/@trackdraw/viewer/dist/static</code> to your site.
          The script has everything in it.
        </p>
        <Snippet heading="index.html" code={standalone} />
      </section>
      <section>
        <h2 id="browsers">Browsers</h2>
        <p>
          Current versions of Chrome, Edge, Firefox and Safari. 3D needs WebGL2.
          Without it the viewer shows the 2D plan by itself.
        </p>
      </section>
    </>
  );
}
