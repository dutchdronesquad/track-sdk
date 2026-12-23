import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Cms } from "../../portal-cms";
import { Portal } from "../../portal-shell";
export const Route = createFileRoute("/cms")({
  head: () => ({ meta: [{ title: "CMS demo · TrackDraw Developers" }] }),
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
