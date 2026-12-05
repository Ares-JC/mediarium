import { useId } from "react";

/**
 * Mediarium's mark in one color (the film-ribbon "M"), for small places like the top bar: it
 * takes the text color, so `text-primary` paints it violet. The full-color icon is MediariumLogo.
 */
export function MediariumMark({ className }: { className?: string }) {
  const maskId = `mm-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className={className ?? "size-6"}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an inline drawing, labelled as one picture
      role="img"
      aria-label="Mediarium"
    >
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <rect
            x="4.26"
            y="16.14"
            width="1.1"
            height="1.5"
            rx="0.25"
            transform="rotate(17.2 4.81 16.89)"
            fill="black"
          />
          <rect
            x="5.25"
            y="12.95"
            width="1.1"
            height="1.5"
            rx="0.25"
            transform="rotate(17.2 5.80 13.70)"
            fill="black"
          />
          <rect
            x="6.24"
            y="9.76"
            width="1.1"
            height="1.5"
            rx="0.25"
            transform="rotate(17.2 6.79 10.51)"
            fill="black"
          />
          <rect
            x="7.23"
            y="6.57"
            width="1.1"
            height="1.5"
            rx="0.25"
            transform="rotate(17.2 7.78 7.32)"
            fill="black"
          />
        </mask>
      </defs>
      <path
        d="M4 19.5 L8.5 5 L13 15 L17.5 5 L21 19.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}
