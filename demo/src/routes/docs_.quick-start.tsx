import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/quick-start")({
  head: () => guideHead("quick-start"),
  component: () => <Docs page="quick-start" />,
});
