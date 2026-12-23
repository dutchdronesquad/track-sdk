import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Playground } from "../../portal-playground";
import { Portal } from "../../portal-shell";
export const Route = createFileRoute("/playground")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Configure the 3D viewer, preview the scene and copy code for your site.",
      },
      { title: "Playground · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <Portal page="/playground">
        <ClientOnly fallback={<main>Loading Playground…</main>}>
          <Playground />
        </ClientOnly>
      </Portal>
    );
  },
});
