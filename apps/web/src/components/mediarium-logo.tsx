export function MediariumLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className={className ?? "size-6"}
      aria-label="Mediarium"
    >
      <g fill="currentColor">
        <path
          fillRule="evenodd"
          d="M4.5 3.5h1.4A1.5 1.5 0 0 1 7.4 5v13.3a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 18.3V5a1.5 1.5 0 0 1 1.5-1.5Zm-.1 6.1v3.6l2.7-1.8Z"
        />
        <rect x="8.6" y="6.5" width="4.4" height="13.3" rx="1.5" opacity=".72" />
        <rect
          x="14.2"
          y="4.4"
          width="4.4"
          height="15.4"
          rx="1.5"
          transform="rotate(15 14.2 19.8)"
          opacity=".5"
        />
        <rect x="2" y="20.7" width="20" height="1.8" rx=".9" />
      </g>
    </svg>
  );
}
