import { createFileRoute } from "@tanstack/react-router";
import { MissingPage } from "../../portal-shell";
export const Route = createFileRoute("/404")({
  head: () => ({
    meta: [
      { name: "portal-status", content: "404" },
      {
        name: "description",
        content:
          "Search the developer guides or return to the TrackDraw Developers home page.",
      },
      { title: "Page not found · TrackDraw Developers" },
    ],
  }),
  component: MissingPage,
});
