import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // Static hosts serve 404.html at the requested URL. Hydrate its prerendered
  // route without redirecting or changing the address shown to the visitor.
  const missingPath =
    typeof document !== "undefined" &&
    document.querySelector('meta[name="portal-status"][content="404"]')
      ? location.pathname
      : undefined;
  return createRouter({
    routeTree,
    defaultPreload: false,
    rewrite: missingPath
      ? {
          input: ({ url }) => {
            if (url.pathname === missingPath) url.pathname = "/404";
            return url;
          },
        }
      : undefined,
  });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
