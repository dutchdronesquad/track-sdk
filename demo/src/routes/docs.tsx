import { createFileRoute } from "@tanstack/react-router";
import { Docs, Portal } from "../../portal";

export const Route = createFileRoute("/docs")({
  head: () => ({ meta: [{ title: "Docs · TrackDraw Developers" }] }),
  component: function Page() {
    return (
      <Portal page="/docs">
        <Docs />
      </Portal>
    );
  },
});
