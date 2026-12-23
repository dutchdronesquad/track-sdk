import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { Portal } from "../../portal-shell";
import { RaceEvent } from "../../race-event/RaceEvent";
export const Route = createFileRoute("/integrations_/race-event")({
  validateSearch: (
    search
  ): { view: "Backend" | "Frontend" | "Management" } => ({
    view:
      search.view === "Backend" || search.view === "Frontend"
        ? search.view
        : "Management",
  }),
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
  component: function RacePage() {
    const { view } = Route.useSearch();
    const initialView = useHydrated() ? view : "Management";
    return (
      <Portal page="/integrations/race-event">
        <RaceEvent key={initialView} initialView={initialView} />
      </Portal>
    );
  },
});
