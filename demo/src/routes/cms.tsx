import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Cms } from "../../portal-cms";
import { Portal } from "../../portal-shell";
export const Route = createFileRoute("/cms")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Compare live and pinned tracks in a simulated CMS Backend and public Frontend.",
      },
      { title: "Backend and Frontend · Integrations · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <Portal page="/cms">
        <ClientOnly fallback={<main>Loading CMS demo…</main>}>
          <Cms />
        </ClientOnly>
      </Portal>
    );
  },
});
