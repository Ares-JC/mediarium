import { useLingui } from "@lingui/react/macro";
import { IconArrowLeft } from "@tabler/icons-react";
import { useCanGoBack, useRouter } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Go back to wherever the user came from (search, a list, another title). When the page was
 * opened directly (a link or a new tab), there is nothing to go back to, so go home instead.
 * With `to`, it always goes to that page instead (e.g. "Explore" from one of its lists).
 */
export function BackButton({
  className,
  label,
  to,
}: {
  className?: string;
  label?: string;
  to?: "/explore";
}) {
  const { t } = useLingui();
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return (
    <Button
      variant="outline"
      size="lg"
      onClick={() => {
        if (to) void router.navigate({ to, search: {} });
        else if (canGoBack) router.history.back();
        else void router.navigate({ to: "/dashboard" });
      }}
      className={cn(
        "border-border/60 bg-background/70 hover:border-primary/50 hover:bg-primary/15 hover:text-primary h-9 rounded-lg ps-3 pe-4 text-sm shadow-lg shadow-black/30 backdrop-blur-md transition-colors hover:shadow-[0_0_14px_-4px] hover:shadow-primary/50",
        className,
      )}
    >
      <IconArrowLeft aria-hidden={true} className="size-4" />
      {label ?? t`Back`}
    </Button>
  );
}

/**
 * The back button, kept in view while scrolling: it stays just under the top bar, so going back
 * never means scrolling all the way up. Takes no space in the layout.
 */
export function StickyBackButton({
  reserveSpace = false,
  ...props
}: Parameters<typeof BackButton>[0] & {
  /** Take the button's height in the layout (pages whose content starts right below it). */
  reserveSpace?: boolean;
}) {
  return (
    <div
      className={`pointer-events-none sticky top-[calc(3.5rem+env(safe-area-inset-top)+0.75rem)] z-40 ${reserveSpace ? "h-9" : "h-0"}`}
    >
      <div className="pointer-events-auto inline-block">
        <BackButton {...props} />
      </div>
    </div>
  );
}
