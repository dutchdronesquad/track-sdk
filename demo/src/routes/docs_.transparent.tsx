import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/transparent")({
  head: () => guideHead("transparent"),
  component: () => <Docs page="transparent" />,
});
