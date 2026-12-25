import logo from "./assets/portal/logo-light.svg";
import { useEffect, useState, type ReactNode } from "react";
import { HeaderIcon } from "./header-icon";
import {
  Moon,
  Sun,
  BookOpen,
  PanelsTopLeft,
  SlidersHorizontal,
  Blocks,
  ExternalLink,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "./components/ui/sheet";
import "./navigation.css";
import "./tokens.css";
import "./portal.css";
import "./developers.css";
import "./docs.css";
import { SearchButton, SearchProvider } from "./docs-search";
import { npmVersion } from "./npm-version";

export const github = "https://github.com/dutchdronesquad/track-sdk";
const menuIcons = [SlidersHorizontal, Blocks, PanelsTopLeft, BookOpen];
const links = [
  ["/playground", "Playground", "Configure a viewer and copy the code"],
  ["/integrations", "Integrations", "From your backend to your visitors"],
  ["/examples", "Examples", "Finished pages to start from"],
  ["/docs", "Docs", "Guides, settings, controls and help"],
];
const groups: [string, string[][]][] = [
  [
    "Build",
    [["/docs/quick-start", "Quick start"], links[0], links[2], links[1]],
  ],
  [
    "Look it up",
    [
      ["/docs/configuration", "Configuration"],
      ["/docs/custom-controls", "Your own controls"],
      ["/docs/snapshots", "Snapshots"],
      ["/showcase", "Showcase"],
    ],
  ],
  [
    "SDK",
    [
      [github + "/releases", "Versions"],
      ["https://www.npmjs.com/package/@trackdraw/viewer", "npm"],
      [github, "GitHub"],
      [github + "/issues/new", "Report a problem"],
    ],
  ],
  [
    "TrackDraw",
    [
      ["https://trackdraw.app/studio", "TrackDraw Studio"],
      ["https://dutchdronesquad.nl", "Dutch Drone Squad"],
    ],
  ],
];
function Brand({ header = false }: { header?: boolean }) {
  return (
    <a className="portal-brand" href="/" aria-label="TrackDraw Developers home">
      {header && <img src={logo} alt="" />}
    </a>
  );
}
function Theme({ header = false }: { header?: boolean }) {
  function toggle() {
    const root = document.documentElement;
    const next =
      getComputedStyle(root).colorScheme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("trackdraw.developers.theme", next);
    } catch {
      /* The choice still applies while storage is blocked. */
    }
  }
  return (
    <button className="theme-toggle" onClick={toggle}>
      <span>
        {header ? <HeaderIcon name="moon" /> : <Moon size={18} aria-hidden />}
        <span>Dark theme</span>
      </span>
      <span>
        {header ? <HeaderIcon name="sun" /> : <Sun size={18} aria-hidden />}
        <span>Light theme</span>
      </span>
    </button>
  );
}
function Header({ page }: { page: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 901px)");
    const close = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);
  const nav = (mobile = false) => (
    <nav aria-label="Developer navigation">
      {links.map(([href, title, hint], i) => {
        const Icon = menuIcons[i];
        return (
          <a
            key={href}
            href={href}
            aria-current={
              (page === "/explorer" ? "/playground" : page) === href
                ? "page"
                : undefined
            }
            onClick={() => setOpen(false)}
          >
            {mobile ? (
              <>
                <Icon aria-hidden />
                <span>
                  {title}
                  <small>{hint}</small>
                </span>
              </>
            ) : (
              title
            )}
          </a>
        );
      })}
    </nav>
  );
  return (
    <header className="portal-nav">
      <div className="portal-width">
        <Brand header />
        {nav()}
        <SearchButton header />
        <a className="repo-link" href={github}>
          GitHub
        </a>
        <Theme header />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button className="menu-toggle" aria-label="Open navigation">
              <HeaderIcon name="menu" size={22} />
            </button>
          </SheetTrigger>
          <SheetContent
            className="portal-menu"
            closeLabel="Close navigation"
            aria-describedby={undefined}
          >
            <SheetTitle className="visually-hidden">
              Developer navigation
            </SheetTitle>
            <Brand />
            <SearchButton onOpen={() => setOpen(false)} />
            {nav(true)}
            <div className="lab-between">
              <Theme />
              <a href={github}>
                GitHub <ExternalLink size={15} aria-hidden />
              </a>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
function Footer({ short }: { short: boolean }) {
  return (
    <footer className={short ? "portal-footer compact" : "portal-footer trail"}>
      <div className="portal-width">
        <div>
          <Brand />
          <div>Open source, Apache 2.0</div> npm {npmVersion}
        </div>
        {groups.map(([label, items]) => (
          <div key={label}>
            <strong>{label}</strong>
            {items.map(([href, title]) => (
              <a href={href} key={href}>
                {title}
              </a>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
export function Portal({
  page,
  children,
}: {
  page: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [page]);
  return (
    <SearchProvider>
      <div className={page === "/" ? "portal portal-home" : "portal"}>
        <Header
          page={
            page === "/cms" || page.startsWith("/integrations/")
              ? "/integrations"
              : page
          }
        />
        {children}
        {/* The Playground fills the window. */}
        {!["/playground", "/explorer"].includes(page) && (
          <Footer
            short={["/docs", "/showcase", "/integrations/race-event"].includes(
              page
            )}
          />
        )}
      </div>
    </SearchProvider>
  );
}
export function MissingPage() {
  return (
    <Portal page="/404">
      <main className="portal-width guide-missing">
        <div>
          <h1>This page has moved or never existed</h1>
          <p>
            Old links from the previous site still work. For anything else,
            search or pick a place to start.
          </p>
          <SearchButton missing />
        </div>
        <nav aria-label="Places to start">
          {[
            ["/docs/quick-start", "Quick start", "Your first track"],
            ["/playground", "Playground", "Configure and copy the code"],
            ["/docs/configuration", "Configuration", "Every setting"],
            [
              "/docs/troubleshooting",
              "Troubleshooting",
              "Start from what you see",
            ],
          ].map(([href, title, hint]) => (
            <a key={href} href={href}>
              {title}
              <span>{hint}</span>
            </a>
          ))}
        </nav>
      </main>
    </Portal>
  );
}
