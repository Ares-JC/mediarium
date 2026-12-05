import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/** How far (px) or how fast (px/ms) a downward swipe has to go to close the sheet. */
const CLOSE_DISTANCE = 90;
const CLOSE_VELOCITY = 0.5;
/** iOS's own easing for sheets. */
const IOS_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * A sheet that slides up from the bottom on phones, like iOS: grab the handle (or the title) and
 * swipe it down to close it, or tap anywhere outside it. On computers it's a centered window.
 * It also works stacked on top of another window (the backdrop is drawn even when nested).
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  // How far down the finger has pulled the sheet
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Swiped away: it keeps sliding down from where the finger left it
  const [swipedAway, setSwipedAway] = useState(false);
  const start = useRef<{ y: number; time: number } | null>(null);

  // Every time it opens, it starts fresh
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDrag(0);
      setSwipedAway(false);
    }
  }

  function close() {
    onOpenChange(false);
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (e.pointerType === "mouse") return;
    start.current = { y: e.clientY, time: e.timeStamp };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: ReactPointerEvent) {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    // Pulling up stretches a little, like a rubber band
    setDrag(dy > 0 ? dy : dy / 6);
  }
  function onPointerEnd(e: ReactPointerEvent) {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const velocity = dy / Math.max(1, e.timeStamp - start.current.time);
    start.current = null;
    setDragging(false);
    if (dy > CLOSE_DISTANCE || (dy > 20 && velocity > CLOSE_VELOCITY)) {
      setSwipedAway(true);
      // Let it finish sliding down, then close
      window.setTimeout(close, 220);
    } else {
      setDrag(0);
    }
  }

  const pulled = Math.max(0, drag);
  const sheetStyle = swipedAway
    ? { transform: "translateY(110%)", transition: `transform 240ms ${IOS_EASE}` }
    : drag !== 0
      ? {
          transform: `translateY(${drag}px)`,
          transition: dragging ? "none" : `transform 320ms ${IOS_EASE}`,
        }
      : undefined;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop
          forceRender={true}
          onClick={close}
          className="data-closed:fade-out-0 data-open:fade-in-0 data-closed:animate-out data-open:animate-in fixed inset-0 isolate z-50 bg-black/60 duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-closed:duration-200 supports-backdrop-filter:backdrop-blur-sm"
          style={
            swipedAway
              ? { opacity: 0, transition: "opacity 240ms ease-out" }
              : pulled > 0
                ? { opacity: Math.max(0.2, 1 - pulled / 400) }
                : undefined
          }
        />
        <DialogPrimitive.Popup
          className={cn(
            "bg-popover ring-foreground/10 fixed z-50 flex flex-col text-sm shadow-2xl ring-1 shadow-black/50 outline-none",
            // Phones: a sheet from the bottom
            "sheet-mobile inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[1.75rem] pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            // Computers: a centered window
            "sm:data-closed:fade-out-0 sm:data-open:fade-in-0 sm:data-closed:zoom-out-95 sm:data-open:zoom-in-95 sm:data-closed:animate-out sm:data-open:animate-in sm:start-1/2 sm:top-1/2 sm:bottom-auto sm:w-full sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:pb-3 sm:duration-300 rtl:sm:translate-x-1/2",
            swipedAway && "sheet-swiped",
            className,
          )}
          style={sheetStyle}
        >
          {/* The grab zone: handle + title, tall enough for a thumb */}
          <div
            className="cursor-grab touch-none pt-2.5 select-none active:cursor-grabbing sm:cursor-auto sm:pt-0"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          >
            <div
              aria-hidden={true}
              className="bg-muted-foreground/40 mx-auto h-1.5 w-11 rounded-full sm:hidden"
            />
            <DialogPrimitive.Title className="px-6 pt-4 pb-3 text-center text-lg font-semibold tracking-tight sm:pt-5">
              {title}
            </DialogPrimitive.Title>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-2">{children}</div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
