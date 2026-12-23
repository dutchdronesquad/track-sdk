import * as Dialog from "@radix-ui/react-dialog";
import { HeaderIcon } from "./header-icon";
import { Search } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { searchGuides } from "./guides";

const OpenSearch = createContext(() => {});
export function SearchButton({
  onOpen,
  header,
}: {
  onOpen?: () => void;
  header?: boolean;
}) {
  const open = useContext(OpenSearch);
  return (
    <button
      className="docs-search"
      aria-label="Search docs"
      aria-haspopup="dialog"
      onClick={() => {
        onOpen?.();
        open();
      }}
    >
      {header ? <HeaderIcon name="search" size={16} /> : <Search size={16} />}
      <span>Search</span>
      <kbd>/</kbd>
    </button>
  );
}
export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const previous = useRef<HTMLElement | null>(null);
  function show() {
    previous.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setActive(0);
    setQuery("");
    setOpen(true);
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.defaultPrevented ||
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest("input,textarea,select")))
      )
        return;
      e.preventDefault();
      show();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  const results = searchGuides(query);
  return (
    <OpenSearch.Provider value={show}>
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="search-overlay" />
          <Dialog.Content
            className="search-panel"
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              (previous.current?.isConnected
                ? previous.current
                : document.querySelector<HTMLElement>(
                    ".portal-nav .docs-search"
                  )
              )?.focus({ preventScroll: true });
            }}
          >
            <Dialog.Title className="visually-hidden">Search docs</Dialog.Title>
            <div>
              <Search size={19} />
              <input
                aria-label="Search docs"
                role="combobox"
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls="guide-results"
                aria-activedescendant={
                  results.length ? "result-" + active : undefined
                }
                placeholder="Search docs"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                  document.getElementById("guide-results")?.scrollTo(0, 0);
                }}
                onKeyDown={(e) => {
                  if (!results.length || e.nativeEvent.isComposing) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    document.getElementById("result-" + active)?.click();
                  }
                  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    e.preventDefault();
                    const next =
                      (active +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        results.length) %
                      results.length;
                    setActive(next);
                    document
                      .getElementById("result-" + next)
                      ?.scrollIntoView({ block: "nearest" });
                  }
                }}
              />
              <Dialog.Close aria-label="Close search">esc</Dialog.Close>
            </div>
            <div id="guide-results" role="listbox" aria-label="Guides">
              {results.map((r, i) => (
                <a
                  href={r.href}
                  role="option"
                  aria-selected={active === i}
                  tabIndex={-1}
                  key={r.href}
                  id={"result-" + i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => setOpen(false)}
                >
                  <span>
                    <strong>{r.title}</strong>
                    {r.description}
                  </span>
                  <small>{r.source}</small>
                </a>
              ))}
            </div>
            {!results.length && (
              <p>No results. Try a setting or method name.</p>
            )}
            <div>
              <span>Arrow keys to choose　 Enter to open</span>
              <span role="status">
                {results.length} result{results.length === 1 ? "" : "s"}
              </span>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </OpenSearch.Provider>
  );
}
