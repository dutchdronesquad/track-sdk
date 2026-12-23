import { useSyncExternalStore } from "react";
function subscribeTheme(notify: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  media.addEventListener("change", notify);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", notify);
  };
}
export function useDarkTheme() {
  return useSyncExternalStore(
    subscribeTheme,
    () => getComputedStyle(document.documentElement).colorScheme === "dark",
    () => false
  );
}
