import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/versions")({
  head: () => guideHead("versions"),
  component: () => <Docs page="versions" />,
});
