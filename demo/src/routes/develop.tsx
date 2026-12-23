import { Portal } from "../../portal-shell";
import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Develop } from "../../develop";
export const Route = createFileRoute("/develop")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Explore working TrackDraw examples and adapt them to your website.",
      },
      { title: "Developer examples · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <Portal page="/develop">
        <ClientOnly fallback={<main>Loading Developer examples…</main>}>
          <Develop />
        </ClientOnly>
      </Portal>
    );
  },
});
