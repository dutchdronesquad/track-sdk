import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Playground } from "../../portal-playground";
import { Portal } from "../../portal-shell";
export const Route = createFileRoute("/explorer")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Test camera commands, playback and viewer events in the SDK preview.",
      },
      { title: "API explorer · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <Portal page="/explorer">
        <ClientOnly fallback={<main>Loading Playground…</main>}>
          <Playground startWithControls />
        </ClientOnly>
      </Portal>
    );
  },
});
