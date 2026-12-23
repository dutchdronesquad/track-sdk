import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/live-or-pinned")({
  head: () => guideHead("live-or-pinned"),
  component: () => <Docs page="live-or-pinned" />,
});
