import {
  createRootRoute,
  HeadContent,
  Scripts,
  Outlet,
} from "@tanstack/react-router";
import "../../../packages/viewer/dist/static/trackdraw-viewer.css";
import "../../app.css";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "description",
        content:
          "Configure an FPV race track viewer, test camera and flight commands, and explore CMS integrations with working examples.",
      },
    ],
    links: [{ rel: "icon", href: "/favicon.ico" }],
  }),
  component: () => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <div id="root">
          <Outlet />
        </div>
        <Scripts />
      </body>
    </html>
  ),
});
