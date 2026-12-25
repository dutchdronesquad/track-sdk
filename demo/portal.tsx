import { Scenes, LoadingTracks } from "./track-guides";
import { Troubleshooting, Versions } from "./help-guides";
import sampleTrack from "./assets/portal/qs-light.webp";
import { Snapshots, Archives } from "./data-guides";
import { Backend, LivePinned, RestApi } from "./backend-guides";
import { CustomControls, Methods, Events } from "./control-guides";
import { Configuration, Transparent } from "./viewer-guides";
import { useEffect, useState } from "react";
import { guides, pages, guideUrl, type Guide } from "./guides";
import { Portal } from "./portal-shell";
import { ChevronDown, ChevronRight } from "lucide-react";
import { quickStart } from "./portal-model";
import { QuickStart, Frameworks } from "./start-guides";
import { npmVersion } from "./npm-version";
const { playground } = quickStart;
function Heading({ index }: { index: number }) {
  const [id, label] = guides.overview.sections[index];
  return <h2 id={id}>{label}</h2>;
}
const legacy: Record<string, Guide> = {
  install: "quick-start",
  snapshot: "quick-start",
  events: "events",
  backend: "backend",
};
function Overview() {
  useEffect(() => {
    function redirect() {
      const id = location.hash.slice(1);
      if (Object.hasOwn(legacy, id))
        location.replace(
          guideUrl(legacy[id]) + location.search + location.hash
        );
    }
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, []);
  return (
    <>
      <div className="docs-start">
        <div>
          <h2>Quick start</h2>
          <p>
            A real track on your own page in four steps. You do not need an
            account.
          </p>
          <div className="install-command">
            <pre>
              <span>npm</span> install @trackdraw/viewer@{npmVersion}
            </pre>
          </div>
          <div className="lab-actions">
            <a className="lab-button hot" href="/docs/quick-start">
              Start
            </a>
            <a href={playground}>Try it in the Playground first</a>
          </div>
        </div>
        <div className="quick-picture">
          <img src={sampleTrack} alt="" />
        </div>
      </div>
      <Heading index={2} />
      <div className="lab-actions">
        {["javascript", "react", "vue", "svelte", "html"].map((id) => (
          <a key={id} className="lab-button" href={"/docs/frameworks#" + id}>
            {guides.frameworks.sections.find(([key]) => key === id)?.[1]}
          </a>
        ))}
      </div>
      <Heading index={0} />
      <div className="docs-tasks">
        {[
          [
            "/docs/loading-tracks",
            "Load a track",
            "A URL, a file, an object or an archive",
          ],
          [
            "/docs/scenes",
            "Choose the scene and camera",
            "Daylight, hall, Sportpaleis Alkmaar or grid",
          ],
          [
            "/docs/custom-controls",
            "Build your own controls",
            "Buttons that follow the state of the viewer",
          ],
          [
            "/docs/backend",
            "Connect your backend",
            "API keys, projects and publishing",
          ],
          [
            "/docs/snapshots",
            "Read the track data",
            "Obstacles and Race Line without a viewer",
          ],
          [
            "/docs/troubleshooting",
            "Fix a problem",
            "Start from what you see on the page",
          ],
        ].map(([href, title, hint]) => (
          <a href={href} key={href}>
            <span>
              <strong>{title}</strong>
              <span>{hint}</span>
            </span>
            <ChevronRight size={17} aria-hidden />
          </a>
        ))}
      </div>
      <Heading index={1} />
      <div className="docs-lookup">
        {[
          ["/docs/configuration", "Configuration", "Every setting and default"],
          ["/docs/methods", "Methods", "mountTrack() to destroy()"],
          ["/docs/events", "Events and state", "on() and getState()"],
          ["/docs/versions", "Versions", "npm and the preview build"],
        ].map(([href, title, hint]) => (
          <div key={href}>
            <a href={href}>{title}</a>
            <p>{hint}</p>
          </div>
        ))}
      </div>
    </>
  );
}
const articles = {
  overview: Overview,
  "quick-start": QuickStart,
  frameworks: Frameworks,
  configuration: Configuration,
  "loading-tracks": LoadingTracks,
  scenes: Scenes,
  transparent: Transparent,
  "custom-controls": CustomControls,
  methods: Methods,
  events: Events,
  backend: Backend,
  "live-or-pinned": LivePinned,
  "rest-api": RestApi,
  snapshots: Snapshots,
  archives: Archives,
  troubleshooting: Troubleshooting,
  versions: Versions,
};
function articleClass(page: Guide) {
  if (page === "overview") return "overview";
  if (page === "loading-tracks" || page === "scenes") return "track-guide";
  if (page === "configuration") return "settings-page";
  if (page === "custom-controls") return "custom-guide";
  if (
    page === "events" ||
    page === "snapshots" ||
    page === "backend" ||
    page === "live-or-pinned" ||
    page === "rest-api" ||
    page === "archives"
  )
    return page + "-guide";
  if (page === "methods") return "methods-guide";
  if (page === "transparent") return "transparent-page";
  const { group } = guides[page];
  if (group === "Help") return "help-guide";
  if (group === "Start") return "start-guide";
  return "lab-docs";
}
export function Docs({ page }: { page: Guide }) {
  const [expanded, setExpanded] = useState(false);
  const { title, description, sections, group } = guides[page];
  const Article = articles[page];
  const showContents =
    sections.length >= 3 &&
    !["overview", "configuration", "quick-start", "troubleshooting"].includes(
      page
    );
  return (
    <Portal page="/docs">
      <main className={"portal-width guide" + (showContents ? " long" : "")}>
        <aside>
          <button
            aria-label={"Docs " + title}
            aria-controls="docs-menu"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <span>
              <span>
                {group === "Start" || group === "Help" ? group : "Docs"}
              </span>
              &nbsp; <strong>{title}</strong>
            </span>
            <ChevronDown size={18} aria-hidden />
          </button>
          <nav id="docs-menu" aria-label="Docs">
            {pages.map((key, i) => {
              const guide = guides[key];
              return (
                <div key={key}>
                  {guide.group &&
                    guide.group !== guides[pages[i - 1]].group && (
                      <strong>{guide.group}</strong>
                    )}
                  <a
                    href={guideUrl(key)}
                    aria-current={page === key ? "page" : undefined}
                  >
                    {guide.title}
                  </a>
                </div>
              );
            })}
          </nav>
        </aside>
        <article className={articleClass(page)}>
          <h1>
            {page === "overview"
              ? "Docs"
              : page === "troubleshooting"
                ? "What do you see?"
                : title}
          </h1>
          {page !== "configuration" && <p>{description}</p>}
          <Article />
        </article>
        {showContents && (
          <nav aria-label="On this page">
            <strong>On this page</strong>
            {sections
              .filter(([id]) =>
                page === "rest-api"
                  ? !["identity", "details"].includes(id)
                  : page === "backend"
                    ? id !== "frontend"
                    : page === "events"
                      ? !["temporary", "events"].includes(id)
                      : page !== "frameworks" ||
                        !["react", "vue", "svelte", "javascript"].includes(id)
              )
              .map(([id, label]) => (
                <a key={id} href={"#" + id}>
                  {page === "events" && id === "state"
                    ? "The state"
                    : id === "html" && page === "frameworks"
                      ? "Without a bundler"
                      : label}
                </a>
              ))}
          </nav>
        )}
      </main>
    </Portal>
  );
}
