import { useLingui } from "@lingui/react/macro";
import { IconArrowLeft } from "@tabler/icons-react";
import { useCanGoBack, useRouter } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Go back to wherever the user came from (search, a list, another title). When the page was
 * opened directly (a link or a new tab), there is nothing to go back to, so go home instead.
 * With `to`, it always goes to that page instead (e.g. Descubrir from one of its "See all" lists).
 */
export function BackButton({
  className,
  label,
  to,
  compact = false,
  iconOnly = false,
}: {
  className?: string;
  label?: string;
  to?: "/discover" | "/following" | "/profile";
  /** In the top bar: only the arrow on phones. */
  compact?: boolean;
  /** Only the arrow, on every screen (the top bar is making room). */
  iconOnly?: boolean;
}) {
  const { t } = useLingui();
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return (
    <Button
      variant="outline"
      size="lg"
      aria-label={label ?? t`Back`}
      onClick={() => {
        if (to) void router.navigate({ to, search: {} });
        else if (canGoBack) router.history.back();
        else void router.navigate({ to: "/following" });
      }}
      className={cn(
        "border-border/60 bg-background/70 hover:border-primary/50 hover:bg-primary/15 hover:text-primary h-9 rounded-lg ps-3 pe-4 text-sm backdrop-blur-md transition-colors hover:shadow-[0_0_14px_-4px] hover:shadow-primary/50",
        className,
      )}
    >
      <IconArrowLeft aria-hidden={true} className="size-4" />
      <span className={iconOnly ? "sr-only" : compact ? "hidden sm:inline" : undefined}>
        {label ?? t`Back`}
      </span>
    </Button>
  );
}
