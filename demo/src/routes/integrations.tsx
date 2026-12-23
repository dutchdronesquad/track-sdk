import { createFileRoute } from "@tanstack/react-router";
import { Portal } from "../../portal-shell";
import { Integrations } from "../../integrations";
export const Route = createFileRoute("/integrations")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Connect your Backend to a public Frontend and publish TrackDraw tracks in your application.",
      },
      { title: "Integrations · TrackDraw Developers" },
    ],
  }),
  component: () => (
    <Portal page="/integrations">
      <Integrations />
    </Portal>
  ),
});
