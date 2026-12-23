import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { Portal } from "../../portal-shell";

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
