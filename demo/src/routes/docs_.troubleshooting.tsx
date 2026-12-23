import { createFileRoute } from "@tanstack/react-router";
import { Docs } from "../../portal";
import { guideHead } from "../../guides";
export const Route = createFileRoute("/docs_/troubleshooting")({
  head: () => guideHead("troubleshooting"),
  component: () => <Docs page="troubleshooting" />,
});
