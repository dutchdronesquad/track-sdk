import { createFileRoute } from "@tanstack/react-router";
import { Portal } from "../../portal-shell";
import { RaceEvent } from "../../race-event/RaceEvent";
export const Route = createFileRoute("/integrations_/race-event")({
  head: () => ({
    meta: [{ title: "Race event website · TrackDraw Developers" }],
  }),
  component: () => (
    <Portal page="/integrations/race-event">
      <RaceEvent />
    </Portal>
  ),
});
