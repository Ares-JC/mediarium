import { useAtomValue } from "jotai";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

import { backdropTrailerAtom } from "@/lib/atoms/backdrop-trailer";

const YoutubeVideo = lazy(() => import("youtube-video-element/react"));

/** Wait this long after the page opens, so the trailer never slows the page down. */
const START_DELAY_MS = 2500;

type NetworkInfo = { type?: string; effectiveType?: string; saveData?: boolean };

/**
 * Whether a silent background trailer may play here: computers only (a mouse and a wide screen),
 * never with "data saver" on or on mobile data. When the browser says what network it's on, it
 * has to be Wi-Fi or cable; browsers that don't say (Safari, Firefox) count as a computer at home.
 */
export function canPlayBackdropTrailer(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.matchMedia("(min-width: 768px) and (pointer: fine)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  if (connection?.saveData) return false;
  if (connection?.type && !["wifi", "ethernet"].includes(connection.type)) return false;
  if (connection?.effectiveType && connection.effectiveType !== "4g") return false;
  return true;
}

/**
 * The title's trailer playing muted behind the header, like streaming apps. It starts a few
 * seconds after the page opens, fades in once it's really playing, pauses while the header is
 * off screen or the tab is hidden, and can be turned off in Settings. The video streams from
 * YouTube to the browser: the server isn't involved.
 */
export function BackdropTrailer({
  videoKey,
  onPlayingChange,
}: {
  videoKey: string;
  onPlayingChange?: (playing: boolean) => void;
}) {
  const enabled = useAtomValue(backdropTrailerAtom);
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Start after a short wait, only where it's allowed
  useEffect(() => {
    if (!enabled || !canPlayBackdropTrailer()) return;
    const timer = window.setTimeout(() => setMounted(true), START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  useEffect(() => {
    onPlayingChange?.(mounted && playing && enabled);
  }, [mounted, playing, enabled, onPlayingChange]);

  // Follow the video, and pause it while unseen
  useEffect(() => {
    const box = boxRef.current;
    if (!mounted || !box) return;
    let video: (HTMLElement & { play?: () => Promise<void>; pause?: () => void }) | null = null;
    let onScreen = true;
    const sync = () => {
      if (!video) return;
      if (onScreen && document.visibilityState === "visible") void video.play?.()?.catch(() => {});
      else video.pause?.();
    };
    const onPlaying = () => setPlaying(true);
    const onStopped = () => setPlaying(false);
    // The video element appears once its code has loaded
    const find = window.setInterval(() => {
      video = box.querySelector("youtube-video");
      if (!video) return;
      window.clearInterval(find);
      video.addEventListener("playing", onPlaying);
      video.addEventListener("pause", onStopped);
      video.addEventListener("ended", onStopped);
      video.addEventListener("error", onStopped);
    }, 200);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(box);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(find);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video?.removeEventListener("playing", onPlaying);
      video?.removeEventListener("pause", onStopped);
      video?.removeEventListener("ended", onStopped);
      video?.removeEventListener("error", onStopped);
    };
  }, [mounted]);

  if (!enabled || !mounted) return null;
  return (
    <div
      ref={boxRef}
      aria-hidden={true}
      // Sized like "object-fit: cover" with container units, so the 16:9 video fills the header
      style={{ containerType: "size" }}
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
        playing ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="absolute top-1/2 left-1/2 h-[max(56.25cqw,100cqh)] w-[max(100cqw,177.78cqh)] -translate-x-1/2 -translate-y-1/2 scale-110">
        <Suspense>
          <YoutubeVideo
            src={`https://www.youtube-nocookie.com/watch?v=${videoKey}`}
            playsInline={true}
            // Media properties of the element (muted, autoplay, loop) and its size
            {...({
              muted: true,
              autoplay: true,
              loop: true,
              style: { width: "100%", height: "100%" },
            } as Record<string, unknown>)}
          />
        </Suspense>
      </div>
    </div>
  );
}
