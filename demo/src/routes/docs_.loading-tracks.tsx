import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/loading-tracks")({
  head: () => guideHead("loading-tracks"),
  component: () => <Docs page="loading-tracks" />,
});
