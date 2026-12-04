import { useLingui } from "@lingui/react/macro";
import { IconCheck, IconLoader } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** How long the button must be held, so a stray tap never logs a watch by mistake. */
export const HOLD_TO_CONFIRM_MS = 900;

/**
 * A round ✓ button that only acts after being held down while a ring fills up (like a loading
 * circle). Letting go early cancels it and shows "Keep holding". Used to mark something watched
 * from a card: movies in lists, and episodes or movies in "Continue watching".
 */
export function HoldToConfirmButton({
  label,
  onConfirm,
  pending = false,
  className = "",
}: {
  /** What a finished hold does, e.g. "Hold to mark S1 E4 as watched". */
  label: string;
  onConfirm: () => void;
  /** The action is running: shows a spinner and ignores new holds. */
  pending?: boolean;
  /** Position, size and visibility (e.g. `absolute end-2 top-2 size-9`). */
  className?: string;
}) {
  const { t } = useLingui();
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function start() {
    if (pending || timer.current) return;
    setHint(false);
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, HOLD_TO_CONFIRM_MS);
  }

  function cancel(showHint: boolean) {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    if (showHint) setHint(true);
  }

  // Ring geometry in a 32-unit box; the svg scales with the button.
  const radius = 14;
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
        className={`z-10 flex touch-none items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-[opacity,background-color,transform] select-none hover:bg-black/75 focus-visible:opacity-100 ${
          holding ? "scale-110" : ""
        } ${className}`}
        render={<button type="button" aria-label={label} />}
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
            className="text-status-completed"
            strokeDasharray={circumference}
            strokeDashoffset={holding ? 0 : circumference}
            style={{
              transition: holding
                ? `stroke-dashoffset ${HOLD_TO_CONFIRM_MS}ms linear`
                : "stroke-dashoffset 150ms ease-out",
            }}
          />
        </svg>
        {pending ? (
          <IconLoader aria-hidden={true} className="size-4 animate-spin" />
        ) : (
          <IconCheck
            aria-hidden={true}
            className={`size-4 transition-colors ${holding ? "text-status-completed" : ""}`}
          />
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {hint ? t`Keep holding to mark as watched` : label}
      </TooltipContent>
    </Tooltip>
  );
}
