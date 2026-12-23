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
      "Run a 3D track on your own page with @trackdraw/viewer 1.3.0. The sample works without a TrackDraw account or API key.",
    sections: [
      [
        "install",
        "Create a project",
        "Install the viewer with npm and Vite.",
        "getting started setup javascript",
      ],
      [
        "snapshot",
        "Add the track and page",
        "Download sample JSON and create index.html.",
      ],
      [
        "mount",
        "Mount the viewer",
        "Call mountTrack() in main.js.",
        "mountTrack css stylesheet",
      ],
      ["run", "Run locally", "Start Vite and open the track."],
    ],
  },
  frameworks: {
    group: "Start",
    title: "Frameworks",
    description:
      "Use the sample snapshot with JavaScript, React or a plain HTML page. These examples use @trackdraw/viewer 1.3.0.",
    sections: [
      ["javascript", "JavaScript", "Mount a viewer from an ES module."],
      ["react", "React", "Clean up the viewer when your component unmounts."],
      [
        "html",
        "HTML without a build",
        "Use the static script and stylesheet.",
        "global CDN",
      ],
    ],
  },
  configuration: {
    group: "Show a track",
    title: "Configuration",
    description:
      "Choose a scene, set the opening view and control how the Race Line appears.",
    sections: [
      [
        "scene",
        "Scene and camera",
        "Set initialView, scene3D and camera3D.",
        "showCameraControls showViewControls",
      ],
      [
        "curtain",
        "showRaceLineCurtain",
        "The translucent sheet between the Race Line and the floor.",
        "height curtain transparent background",
      ],
      [
        "flight",
        "Fly through the track",
        "Set the speed and playback controls.",
        "flyThrough speedMps loop autoplay showControls",
      ],
    ],
  },
  events: {
    group: "Control the viewer",
    title: "Events and state",
    description:
      "Build your own controls and keep them in sync with the viewer.",
    sections: [
      [
        "events",
        "SDK preview setup",
        "Install the local viewer and schema packages.",
        "commands",
      ],
      [
        "state",
        "getState()",
        "Read camera and flight availability before enabling controls.",
        "viewer.getState cameraReady flightAvailable statechange flight.play",
      ],
      [
        "listen",
        "Listen for events",
        "Follow changes to the view, camera and flight.",
        "on() destroy() viewchange scenechange camerachange flightstart flightpause flightresume flightprogress flightstop flightend",
      ],
    ],
  },
  backend: {
    group: "Backend",
    title: "Connect your backend",
    description:
      "Connect an authenticated Backend to a public Frontend with the SDK preview.",
    sections: [
      [
        "backend",
        "Backend integration",
        "Resolve a saved presentation on the server.",
        "createTrackDrawClient parsePresentation resolvePresentation apiKey CMS projects.list viewerSnapshot",
      ],
      [
        "publish",
        "Live or pinned",
        "Choose when visitors see project changes.",
        "publishing snapshot",
      ],
      [
        "frontend",
        "Frontend",
        "Mount the authorized options on your event page.",
        "fetch mountTrack integrations",
      ],
    ],
  },
  snapshots: {
    group: "Track data",
    title: "Snapshots",
    description:
      "Load a saved track without connecting the viewer to a live project.",
    sections: [
      [
        "load",
        "Load a track",
        "Serve a snapshot as a JSON file.",
        "url file object data",
      ],
      [
        "update",
        "Update a snapshot",
        "Publish a new revision deliberately.",
        "pin version",
      ],
    ],
  },
  troubleshooting: {
    group: "Help",
    title: "Troubleshooting",
    description: "Find out why a track is blank or a control is unavailable.",
    sections: [
      [
        "blank",
        "Blank viewer",
        "Check the container and the snapshot response.",
        "missing track height 404",
      ],
      [
        "controls",
        "Disabled controls",
        "Check the view and SDK version.",
        "flight camera",
      ],
      [
        "versions",
        "Versions",
        "Choose between npm and the SDK preview.",
        "release",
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
const entries = pages.flatMap((page) => {
  const { title, description, sections } = guides[page];
  const href = guideUrl(page);
  return [
    { title, description, href, source: "Docs", aliases: "" },
    ...sections.map(([id, label, hint, aliases]) => ({
      title: label,
      description: hint,
      href: href + "#" + id,
      source: title,
      aliases: aliases ?? "",
    })),
  ];
});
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
