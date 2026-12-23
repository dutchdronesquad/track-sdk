import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Scenarios } from "../../app";
export const Route = createFileRoute("/scenarios")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      {
        name: "description",
        content:
          "Maintainer scenarios for checking viewer rendering and interactions.",
      },
      { title: "Scenarios · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <ClientOnly fallback={<main>Loading Scenarios…</main>}>
        <Scenarios />
      </ClientOnly>
    );
  },
});
