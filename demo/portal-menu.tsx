import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  Blocks,
  BookOpen,
  Monitor,
  Moon,
  PanelsTopLeft,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { useCallback, useEffect, useState, type RefObject } from "react";

const icons = [SlidersHorizontal, Blocks, PanelsTopLeft, BookOpen];
const themes = [
  ["light", "Light theme", Sun],
  ["dark", "Dark theme", Moon],
  ["system", "System theme", Monitor],
] as const;

function ThemeChoice() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme ?? "system"
  );
  function choose(next: string) {
    setTheme(next);
    // Without data-theme the colors follow the device.
    if (next === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try {
      if (next === "system")
        localStorage.removeItem("trackdraw.developers.theme");
      else localStorage.setItem("trackdraw.developers.theme", next);
    } catch {
      /* The choice still applies while storage is blocked. */
    }
  }
  return (
    <div className="theme-choice" role="group" aria-label="Theme">
      {themes.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={value === theme}
          onClick={() => choose(value)}
        >
          <span>
            <Icon size={18} aria-hidden />
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * The menu below the header on phones and tablets. The dialog is not modal, so
 * the header stays usable. It covers the page below the header as a backdrop.
 */
export function PortalMenu({
  header,
  links,
  current,
  github,
  open,
  setOpen,
}: {
  header: RefObject<HTMLElement | null>;
  links: string[][];
  current: string;
  github: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const [top, setTop] = useState(0);
  const measure = useCallback(
    () =>
      setTop(Math.max(0, header.current?.getBoundingClientRect().bottom ?? 0)),
    [header]
  );
  useEffect(() => {
    if (!open) return;
    const sync = () => {
      if (matchMedia("(min-width: 901px)").matches) setOpen(false);
      else measure();
    };
    addEventListener("resize", sync);
    return () => removeEventListener("resize", sync);
  }, [open, setOpen, measure]);
  const close = () => setOpen(false);
  return (
    <Dialog.Root
      modal={false}
      open={open}
      onOpenChange={(next) => {
        if (next) measure();
        setOpen(next);
      }}
    >
      <Dialog.Trigger
        className="menu-toggle"
        aria-label={open ? "Close navigation" : "Open navigation"}
      >
        <span className="menu-lines" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          className="portal-menu"
          style={{ top }}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Radix skips links and would start at the theme buttons.
            event.preventDefault();
            (event.currentTarget as HTMLElement).querySelector("a")?.focus();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <Dialog.Title className="visually-hidden">
            Developer navigation
          </Dialog.Title>
          <div className="portal-menu-panel">
            <nav aria-label="Developer navigation">
              {links.map(([href, title], i) => {
                const Icon = icons[i];
                return (
                  <a
                    key={href}
                    href={href}
                    aria-current={current === href ? "page" : undefined}
                    onClick={close}
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden />
                    {title}
                  </a>
                );
              })}
            </nav>
            <div className="portal-menu-tools">
              <a href={github}>
                GitHub <ArrowUpRight size={15} aria-hidden />
              </a>
              <ThemeChoice />
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
