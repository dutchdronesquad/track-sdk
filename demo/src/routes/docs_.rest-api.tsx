import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/rest-api")({
  head: () => guideHead("rest-api"),
  component: () => <Docs page="rest-api" />,
});
