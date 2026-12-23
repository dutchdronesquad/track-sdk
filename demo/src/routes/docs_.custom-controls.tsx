import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/custom-controls")({
  head: () => guideHead("custom-controls"),
  component: () => <Docs page="custom-controls" />,
});
