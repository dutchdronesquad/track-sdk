import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/methods")({
  head: () => guideHead("methods"),
  component: () => <Docs page="methods" />,
});
