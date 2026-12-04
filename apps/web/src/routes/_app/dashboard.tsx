import { createFileRoute, redirect } from "@tanstack/react-router";

/** The old Home page: Siguiendo is home now, so old links and bookmarks land there. */
export const Route = createFileRoute("/_app/dashboard")({
  beforeLoad: () => {
    throw redirect({ to: "/following", replace: true });
  },
});
