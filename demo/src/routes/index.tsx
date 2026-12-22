import { createFileRoute } from "@tanstack/react-router";
import { Home, Portal } from "../../portal";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "TrackDraw Developers" }] }),
  component: function Page() {
    useEffect(() => {
      if (["#track", "#details", "#hero-title"].includes(location.hash))
        location.replace("/showcase" + location.search + location.hash);
    }, []);
    return (
      <Portal page="/">
        <main>
          <Home />
        </main>
      </Portal>
    );
  },
});
