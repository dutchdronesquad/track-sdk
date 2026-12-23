import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/events")({
  head: () => guideHead("events"),
  component: () => <Docs page="events" />,
});
