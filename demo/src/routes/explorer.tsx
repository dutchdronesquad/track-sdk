import { createFileRoute } from "@tanstack/react-router";
import { Explorer } from "../../portal-explorer";
import { Portal } from "../../portal";
export const Route = createFileRoute("/explorer")({
  head: () => ({ meta: [{ title: "API explorer · TrackDraw Developers" }] }),
  component: function Page() {
    return (
      <Portal page="/explorer">
        <Explorer />
      </Portal>
    );
  },
});
