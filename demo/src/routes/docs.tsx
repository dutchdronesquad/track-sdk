import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs")({
  head: () => guideHead("overview"),
  component: () => <Docs page="overview" />,
});
