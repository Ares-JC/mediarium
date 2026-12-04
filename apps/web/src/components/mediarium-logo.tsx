export function MediariumLogo({ className }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="Mediarium"
      draggable={false}
      className={`${className ?? "size-6"} shrink-0 rounded-[22%] object-cover`}
    />
  );
}
