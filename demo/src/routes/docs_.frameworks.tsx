import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/frameworks")({
  head: () => guideHead("frameworks"),
  component: () => <Docs page="frameworks" />,
});
