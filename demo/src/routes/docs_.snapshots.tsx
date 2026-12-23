import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/snapshots")({
  head: () => guideHead("snapshots"),
  component: () => <Docs page="snapshots" />,
});
