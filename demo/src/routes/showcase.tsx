import { createFileRoute } from "@tanstack/react-router";
import { Showcase } from "../../showcase";
export const Route = createFileRoute("/showcase")({
  head: () => ({ meta: [{ title: "Showcase · TrackDraw Developers" }] }),
  component: function Page() {
    return <Showcase />;
  },
});
