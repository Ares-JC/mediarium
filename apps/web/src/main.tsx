import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { orpc, queryClient } from "@/lib/orpc/client";
import "@/lib/install-prompt";
import { applyTextSize } from "@/lib/text-size";

import { routeTree } from "./routeTree.gen";

// Text size from Settings, applied before the first paint
applyTextSize();

// After Mediarium is updated, a tab left open still asks for the old version's files, which no
// longer exist ("Something went wrong"). Reload once to pick up the new version.
const RELOAD_KEY = "mediarium:reloaded-for-update";
window.addEventListener("vite:preloadError", (event) => {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)) return;
    sessionStorage.setItem(RELOAD_KEY, "1");
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});
window.addEventListener("load", () => {
  // A healthy load clears the flag, so the next update can reload again
  setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOAD_KEY);
    } catch {
      // Storage unavailable (private mode): nothing to clear
    }
  }, 10_000);
});

const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultPreloadStaleTime: 60_000,
  // Show loading skeletons only when a page actually takes a moment; pages with cached data
  // (most of them) then switch instantly instead of flashing a skeleton for half a second.
  defaultPendingMs: 200,
  defaultPendingMinMs: 300,
  scrollRestoration: true,
  context: { orpc, queryClient },
  Wrap: function WrapComponent({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
