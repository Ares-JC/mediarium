import { useLingui } from "@lingui/react/macro";
import { IconHeart, IconHeartFilled, IconLoader } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";

/** How long the heart must be held, like the ✓ on cards: a stray click never changes it. */
const HOLD_MS = 700;

/**
 * The heart. Like the ✓ on cards, it only acts after being held down while a ring fills up
 * around it; letting go early cancels it and shows "Keep holding". Works the same to add and to
 * remove a favorite.
 */
export function FavoriteButton({
  className,
  activeClassName = "",
  idleClassName = "",
  iconClassName = "size-4.5",
}: {
  className: string;
  activeClassName?: string;
  idleClassName?: string;
  iconClassName?: string;
}) {
  const { t } = useLingui();
  const { isFavorite } = useTitleUserInfo();
  const { handleFavorite } = useTitleActions();
  const [holding, setHolding] = useState(false);
  const [pending, setPending] = useState(false);
  const [hint, setHint] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function confirm() {
    setPending(true);
    try {
      await handleFavorite();
    } finally {
      setPending(false);
    }
  }

  function start() {
    if (pending || timer.current) return;
    setHint(false);
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      void confirm();
    }, HOLD_MS);
  }

  function cancel(showHint: boolean) {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    if (showHint) setHint(true);
  }

  const label = isFavorite ? t`Hold to remove from favorites` : t`Hold to add to favorites`;
  // Ring geometry in a 32-unit box; the svg scales with the button
  const radius = 14.5;
  const circumference = 2 * Math.PI * radius;

  return (
    <Tooltip
      open={tooltipOpen || hint}
      onOpenChange={(open) => {
        setTooltipOpen(open);
        if (!open) setHint(false);
      }}
    >
      <TooltipTrigger
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          start();
        }}
        onPointerUp={() => cancel(true)}
        onPointerLeave={() => cancel(false)}
        onPointerCancel={() => cancel(false)}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") cancel(true);
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative touch-none select-none ${className} ${isFavorite ? activeClassName : idleClassName} ${
          holding ? "scale-110" : ""
        }`}
        render={
          <button type="button" aria-label={label} aria-pressed={isFavorite} aria-busy={pending} />
        }
      >
        <svg
          aria-hidden={true}
          viewBox="0 0 32 32"
          className="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="text-rose-400"
            strokeDasharray={circumference}
            strokeDashoffset={holding ? 0 : circumference}
            style={{
              transition: holding
                ? `stroke-dashoffset ${HOLD_MS}ms linear`
                : "stroke-dashoffset 150ms ease-out",
            }}
          />
        </svg>
        {pending ? (
          <IconLoader aria-hidden={true} className={`${iconClassName} animate-spin`} />
        ) : isFavorite ? (
          <IconHeartFilled
            aria-hidden={true}
            className={`${iconClassName} animate-in zoom-in-50 text-rose-400 duration-300`}
          />
        ) : (
          <IconHeart
            aria-hidden={true}
            className={`${iconClassName} transition-colors ${holding ? "text-rose-400" : ""}`}
          />
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {hint ? t`Keep holding to change the favorite` : label}
      </TooltipContent>
    </Tooltip>
  );
}
