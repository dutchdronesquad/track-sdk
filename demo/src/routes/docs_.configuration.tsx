import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/configuration")({
  head: () => guideHead("configuration"),
  component: () => <Docs page="configuration" />,
});
