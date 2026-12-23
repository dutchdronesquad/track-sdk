import { createFileRoute } from "@tanstack/react-router";
import { Portal } from "../../portal-shell";
import { RaceEvent } from "../../race-event/RaceEvent";
export const Route = createFileRoute("/integrations_/race-event")({
  head: () => ({
    meta: [
      {
        name: "description",
        content:
          "Follow a race event from Backend track selection to the public Frontend.",
      },
      { title: "Race event website · Integrations · TrackDraw Developers" },
    ],
  }),
  component: () => (
    <Portal page="/integrations/race-event">
      <RaceEvent />
    </Portal>
  ),
});
