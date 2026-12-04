import { createFileRoute, redirect } from "@tanstack/react-router";

/** The old Home page: Descubrir replaced it, so old links and bookmarks land there. */
export const Route = createFileRoute("/_app/dashboard")({
  beforeLoad: () => {
    throw redirect({ to: "/discover", replace: true });
  },
});
