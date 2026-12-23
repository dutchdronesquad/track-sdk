import {
  methods,
  methodId,
  mainEvents,
  temporaryEvents,
  fields,
} from "./control-reference";
import { settings, settingId } from "./viewer-settings";
export const guides = {
  overview: {
    group: "",
    title: "Overview",
    description:
      "Show a TrackDraw track on your page, and connect it to your own application.",
    sections: [
      ["tasks", "Common tasks", "Find a guide for your application."],
      [
        "reference",
        "Look something up",
        "Viewer settings, controls and SDK versions.",
      ],
      [
        "framework",
        "Pick your framework",
        "JavaScript, React or HTML without a build.",
      ],
    ],
  },
  "quick-start": {
    group: "Start",
    title: "Quick start",
    description:
      "A real track on your own page in four steps. You need Node.js 22 or newer. You do not need an account.",
    sections: [
      [
        "install",
        "Create a project",
        "Install the viewer with npm and Vite.",
        "getting started setup javascript",
      ],
      [
        "snapshot",
        "Add a track",
        "Download harbour.snapshot.json into the public folder.",
      ],
      [
        "mount",
        "Show it",
        "Call mountTrack() in src/main.ts.",
        "mountTrack css stylesheet",
      ],
      ["run", "Run it", "Start Vite and open the track."],
    ],
  },
  frameworks: {
    group: "Start",
    title: "Frameworks",
    description:
      "One viewer for every framework. Mount it when the element exists and destroy it when the component goes away. There is no separate React package.",
    sections: [
      ["component", "Component", "Choose a framework for your viewer."],
      ["react", "React", "Mount and clean up a React component."],
      ["vue", "Vue", "Use a Vue 3 template ref with onMounted."],
      ["svelte", "Svelte", "Mount a viewer in Svelte 5."],
      ["javascript", "JavaScript", "Mount a viewer from an ES module."],
      ["server", "Server rendering", "Load the viewer in the browser.", "SSR"],
      [
        "html",
        "HTML without a build",
        "Use the static script and stylesheet.",
        "global CDN bundler",
      ],
      ["browsers", "Browsers", "Check WebGL 2 support."],
    ],
  },
  "loading-tracks": {
    group: "Show a track",
    title: "Loading tracks",
    description:
      "The viewer takes an address, a file or an object. It checks every track before it draws.",
    sections: [
      [
        "sources",
        "Sources",
        "Choose a snapshot or archive and check size limits.",
        "File Blob URL zip JSON",
      ],
      ["status", "What visitors see", "Show loading, ready and error states."],
      [
        "replace",
        "Replace the track",
        "Keep your settings while loading another course.",
        "setSource()",
      ],
    ],
  },
  scenes: {
    group: "Show a track",
    title: "Scenes and camera",
    description:
      "Choose what surrounds the course and where a visitor starts looking.",
    sections: [
      [
        "scenes",
        "Scenes",
        "Compare Grid, Daylight, Sports hall and Sportpaleis Alkmaar.",
      ],
      [
        "size",
        "Larger courses",
        "Diagnose alignment without scaling the gates.",
      ],
      [
        "opening",
        "Opening camera",
        "Position the camera and its target in metres.",
      ],
      ["phones", "On phones", "Frame the course in a narrow container."],
    ],
  },
  transparent: {
    group: "Show a track",
    title: "Transparent background",
    description:
      "The viewer draws the course and its floor, nothing else. Your page shows through.",
    sections: [
      ["try", "Try it", "Preview a transparent track on three backgrounds."],
      [
        "changes",
        "What changes",
        "Compare framed and transparent presentation.",
      ],
      [
        "stream",
        "In a livestream",
        "Use the viewer as an OBS browser source.",
        "overlay",
      ],
    ],
  },
  configuration: {
    group: "Show a track",
    title: "Configuration",
    description:
      "Every setting with its default. A setting without a label is on npm. Settings marked Preview need the preview build.",
    sections: [
      ...settings.map(
        ({ id, title }) => [id, title, "Viewer settings and defaults."] as const
      ),
      [
        "defaults",
        "Where a value comes from",
        "Compare saved scenes, overrides and Playground starting values.",
      ],
      [
        "json",
        "Presentation JSON",
        "Separate saved settings from host options.",
      ],
    ],
  },
  "custom-controls": {
    group: "Control the viewer",
    title: "Your own controls",
    description:
      "Hide the built-in buttons, send commands from your own, and let the viewer tell you what they should show.",
    sections: [
      ["live", "Live example", "Try the host toolbar and timeline."],
      [
        "hide",
        "Hide the built-in buttons",
        "Keep flight enabled while removing the viewer toolbar.",
      ],
      [
        "commands",
        "Commands and state",
        "Play, pause and resume with JavaScript or React.",
        "custom toolbar",
      ],
      [
        "missing",
        "Missing flight",
        "Handle 2D, missing Race Lines and WebGL fallback.",
      ],
      ["dispose", "Clean up", "Remove listeners and release the viewer."],
    ],
  },
  methods: {
    group: "Control the viewer",
    title: "Methods",
    description:
      "mountTrack() returns the viewer with these methods. A camera or flight command returns true when it is accepted. It returns false when nothing happened, and never throws.",
    sections: methods.map(
      ({ id, title }) =>
        [id, title, "Viewer methods and return values."] as const
    ),
  },
  events: {
    group: "Control the viewer",
    title: "Events and state",
    description:
      "The viewer tells you when something changes, whoever caused it: your code, a built-in button or the end of a lap.",
    sections: [
      [
        "subscribe",
        "Subscribe",
        "Follow state changes in JavaScript and React.",
        "useSyncExternalStore",
      ],
      [
        "listen",
        "Three events",
        "Update controls, follow progress and handle the end of a flight.",
        Object.keys(mainEvents).join(" "),
      ],
      [
        "temporary",
        "Seven temporary events",
        "Events planned for removal.",
        Object.keys(temporaryEvents).join(" "),
      ],
      [
        "state",
        "getState()",
        "Read a complete snapshot of the viewer.",
        Object.keys(fields).join(" ") + " viewer.getState",
      ],
      ["react", "In React", "Read viewer state with useSyncExternalStore."],
      ["errors", "Errors", "Handle rejected loads and 3D fallback."],
      [
        "events",
        "SDK preview setup",
        "Install the local viewer and schema packages.",
      ],
    ],
  },
  backend: {
    group: "Backend",
    title: "Connect your backend",
    description:
      "Your server reads tracks with an API key. The browser only talks to your server.",
    sections: [
      [
        "backend",
        "Store the key",
        "Restrict access to selected projects.",
        "tracks:read team_id apiKey",
      ],
      [
        "projects",
        "List the projects",
        "Build a paginated project picker.",
        "createTrackDrawClient projects.list cursor Laravel",
      ],
      [
        "publish",
        "Publish a copy",
        "Review and pin the selected revision.",
        "viewerSnapshot CMS",
      ],
      [
        "frontend",
        "Serve the frontend",
        "Authorise the event before mounting the viewer.",
        "mountTrack fetch",
      ],
      ["failures", "When a request fails", "Keep the last approved copy."],
    ],
  },
  "live-or-pinned": {
    group: "Backend",
    title: "Live or pinned",
    description:
      "Decide when an edit in Studio reaches your visitors. Choose pinned when in doubt.",
    sections: [
      [
        "compare",
        "The difference",
        "Compare a live link with a published snapshot.",
      ],
      [
        "pin",
        "Publish a copy",
        "Validate a presentation and store its snapshot privately.",
        "parsePresentation resolvePresentation",
      ],
      ["refresh", "Newer versions", "Review new revisions before publishing."],
      [
        "presentation",
        "How it looks",
        "Keep viewer settings next to a track.",
        "parsePresentation",
      ],
      ["gone", "When it is gone", "Handle a deleted project or revoked key."],
    ],
  },
  "rest-api": {
    group: "Backend",
    title: "REST API",
    description:
      "For servers in any language. These four requests are all you need to show tracks. The answers on this page are fictional.",
    sections: [
      ["requests", "Four requests", "Read projects from your server."],
      ["request", "Make a request", "Use the API key on the server."],
      ["identity", "Check the key", "GET /me"],
      ["list", "List projects", "GET /projects"],
      ["details", "Project details", "GET /projects/{id}"],
      ["snapshot", "Viewer snapshot", "GET /projects/{id}/viewer-snapshot"],
      [
        "errors",
        "Errors",
        "Handle problem details and rate limits.",
        "Retry-After 429",
      ],
    ],
  },
  snapshots: {
    group: "Track data",
    title: "Snapshots",
    description:
      "A snapshot is one track in a JSON file. You can read and check it without the viewer.",
    sections: [
      [
        "load",
        "The files",
        "Choose a design, viewer snapshot or offline archive.",
        "url file object data",
      ],
      [
        "read",
        "Read a track",
        "Read metadata and obstacles with @trackdraw/schema.",
        "validateViewerDesignSnapshot",
      ],
      [
        "check",
        "Check a file",
        "Validate a local JSON or ZIP in your browser.",
        "validator assertViewerSnapshotSupported compatibility",
      ],
      [
        "update",
        "Version numbers",
        "Distinguish package, snapshot and presentation versions.",
        "pin version",
      ],
    ],
  },
  archives: {
    group: "Track data",
    title: "Offline archives",
    description:
      "One file with a track and every texture it uses. For a venue without internet, or when artwork must stay exactly as approved.",
    sections: [
      [
        "show",
        "Show an archive",
        "Open a local file or serve a .tdviewer.zip URL.",
        "mountTrack",
      ],
      ["offline", "Without internet", "Prepare the host for offline viewing."],
      [
        "make",
        "Make or read one",
        "Capture approved artwork and release local URLs.",
        "createViewerArchiveAssets assetResolver readViewerArchive dispose",
      ],
      [
        "missing",
        "Missing texture",
        "Handle incomplete archives and unavailable images.",
      ],
    ],
  },
  troubleshooting: {
    group: "Help",
    title: "Troubleshooting",
    description:
      "Pick the symptom. Every answer starts with something you can check.",
    sections: [
      [
        "blank",
        "The page stays empty",
        "Check the container and the browser console.",
        "blank height missing viewer",
      ],
      [
        "controls",
        "Buttons look broken",
        "Check the viewer stylesheet and package versions.",
        "disabled controls css",
      ],
      [
        "loading",
        "The track does not load",
        "Check the response and the snapshot format.",
        "404 fetch",
      ],
      ["2d", "Only 2D is shown", "Check the view and WebGL support."],
      [
        "flight",
        "The flight does not start",
        "The play button is missing, or flight.play() returns false. Check these in order.",
        "flyThrough flightAvailable",
      ],
      [
        "fit",
        "The course does not fit in view",
        "Check the opening camera and the size of the viewer.",
      ],
      [
        "artwork",
        "Obstacles have no artwork",
        "Check the image requests and archive assets.",
        "textures",
      ],
      [
        "react",
        "Two viewers appear in React",
        "Check the effect cleanup.",
        "destroy StrictMode",
      ],
      [
        "scroll",
        "The page will not scroll over the viewer",
        "Check which element receives wheel and touch input.",
      ],
    ],
  },
  versions: {
    group: "Help",
    title: "Versions",
    description:
      "What you get from npm, what is only in the preview build, and what will still change.",
    sections: [
      ["features", "What is where", "Compare SDK features by version."],
      [
        "install",
        "Install the release",
        "Use the same version of both packages.",
      ],
      ["preview", "Preview build", "Build from the main branch for testing."],
      [
        "planned",
        "Planned",
        "Check upcoming changes to preview names.",
        "migration",
      ],
    ],
  },
} as const;
export type Guide = keyof typeof guides;
export const pages = Object.keys(guides) as Guide[];
export function guideUrl(page: Guide) {
  return page === "overview" ? "/docs" : "/docs/" + page;
}
export function guideHead(page: Guide) {
  const { title, description } = guides[page];
  return {
    meta: [
      {
        title:
          (page === "overview" ? "Docs" : title + " · Docs") +
          " · TrackDraw Developers",
      },
      { name: "description", content: description },
    ],
  };
}
type SearchEntry = {
  title: string;
  description: string;
  source: string;
  href: string;
  aliases: string;
};
const entries = pages.flatMap<SearchEntry>((page) => {
  const { title, description, sections } = guides[page];
  const href = guideUrl(page);
  return [
    { title, description, href, source: "Docs", aliases: "" },
    ...(page === "methods"
      ? methods.flatMap(({ items }) =>
          items
            .filter(([name]) => name !== "getState")
            .map(([name, description]) => ({
              title: name + "()",
              description,
              href: href + "#" + methodId(name),
              source: title,
              aliases: "",
            }))
        )
      : []),
    ...(page === "configuration"
      ? settings.flatMap(({ items }) =>
          items.map(([name, , , description]) => ({
            title: name,
            description:
              name === "showRaceLineCurtain"
                ? "The translucent sheet between the Race Line and the floor."
                : description,
            href: href + "#" + settingId(name),
            source: "Setting",
            aliases: name === "showRaceLineCurtain" ? "height curtain" : "",
          }))
        )
      : []),
    ...sections.map(([id, label, hint, aliases]) => ({
      title: label,
      description: hint,
      href: href + "#" + id,
      source: title,
      aliases: aliases ?? "",
    })),
  ];
});
entries.push(
  {
    title: "Hide the curtain in a scene",
    description:
      "The same track in Grid and Sportpaleis, with and without curtain.",
    source: "Guide",
    href: "/docs/configuration#hide-curtain",
    aliases: "",
  },
  {
    title: "Blog article",
    description: "A calm track without the height curtain.",
    source: "Example",
    href: "/develop?recipe=embed",
    aliases: "",
  }
);
const normalize = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");
export function searchGuides(query: string) {
  const key = normalize(query);
  if (!query.trim()) return entries.filter((entry) => entry.source === "Docs");
  if (!key) return [];
  return entries
    .filter((entry) =>
      [entry.title, entry.description, ...entry.aliases.split(" ")].some(
        (value) => normalize(value).includes(key)
      )
    )
    .sort(
      (a, b) =>
        Number(normalize(b.title) === key) - Number(normalize(a.title) === key)
    );
}
