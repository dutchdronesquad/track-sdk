import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/backend")({
  head: () => guideHead("backend"),
  component: () => <Docs page="backend" />,
});
