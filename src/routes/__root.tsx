/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import css from "~/styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }, { title: "Game Arcade" }],
    links: [{ rel: "stylesheet", href: css }, { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap" }],
  }),
  component: () => (
    <html lang="en"><head><HeadContent /></head>
      <body><Outlet /><Scripts /></body></html>
  ),
});
