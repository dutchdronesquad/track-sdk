import { Portal } from "../../portal-shell";
import { createFileRoute } from "@tanstack/react-router";
import { Showcase } from "../../showcase";
export const Route = createFileRoute("/showcase")({
  head: () => ({
    meta: [
      {
        name: "description",
        content: "Explore a sample FPV course in 2D and 3D with TrackDraw.",
      },
      { title: "Showcase · TrackDraw Developers" },
    ],
  }),
  component: function Page() {
    return (
      <Portal page="/showcase">
        <Showcase />
      </Portal>
    );
  },
});
