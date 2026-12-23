import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/archives")({
  head: () => guideHead("archives"),
  component: () => <Docs page="archives" />,
});
