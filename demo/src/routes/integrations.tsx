import { createFileRoute } from "@tanstack/react-router";
import { Portal } from "../../portal-shell";
import { Integrations } from "../../integrations";
export const Route = createFileRoute("/integrations")({
  head: () => ({ meta: [{ title: "Integrations · TrackDraw Developers" }] }),
  component: () => (
    <Portal page="/integrations">
      <Integrations />
    </Portal>
  ),
});
