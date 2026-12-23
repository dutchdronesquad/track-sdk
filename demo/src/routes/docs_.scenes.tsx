import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/scenes")({
  head: () => guideHead("scenes"),
  component: () => <Docs page="scenes" />,
});
