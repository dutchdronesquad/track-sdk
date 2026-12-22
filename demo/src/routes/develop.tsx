import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Develop } from "../../develop";
export const Route = createFileRoute("/develop")({
  head: () => ({
    meta: [{ title: "Developer examples · TrackDraw Developers" }],
  }),
  component: function Page() {
    return (
      <ClientOnly fallback={<main>Loading Developer examples…</main>}>
        <Develop />
      </ClientOnly>
    );
  },
});
