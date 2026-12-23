import { createFileRoute } from "@tanstack/react-router";
import { MissingPage } from "../../portal-shell";
export const Route = createFileRoute("/404")({
  head: () => ({
    meta: [
      { name: "portal-status", content: "404" },
      { title: "Page not found · TrackDraw Developers" },
    ],
  }),
  component: MissingPage,
});
