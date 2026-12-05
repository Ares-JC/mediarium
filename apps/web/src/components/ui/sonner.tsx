import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
  IconLoader,
} from "@tabler/icons-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: <IconCircleCheck className="size-5" />,
        info: <IconInfoCircle className="size-5" />,
        warning: <IconAlertTriangle className="size-5" />,
        error: <IconAlertOctagon className="size-5" />,
        loading: <IconLoader className="size-5 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          "--width": "25rem",
        } as React.CSSProperties
      }
      // Our own look: a glass card with presence (round icon, bold title, pill buttons)
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "cn-toast group/toast pointer-events-auto flex w-full items-center gap-3.5 rounded-[1.375rem] border border-white/10 bg-[color-mix(in_oklab,var(--popover)_80%,transparent)] py-3.5 ps-3.5 pe-3 text-[var(--popover-foreground)] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.75)] ring-1 ring-black/20 backdrop-blur-2xl backdrop-saturate-150",
          icon: "flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-foreground group-data-[type=success]/toast:bg-primary/15 group-data-[type=success]/toast:text-primary group-data-[type=error]/toast:bg-destructive/15 group-data-[type=error]/toast:text-destructive group-data-[type=warning]/toast:bg-amber-500/15 group-data-[type=warning]/toast:text-amber-400",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-[0.9375rem] leading-snug font-semibold",
          description: "text-muted-foreground text-[0.8125rem] leading-snug",
          actionButton:
            "bg-primary text-primary-foreground h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold transition-transform active:scale-95",
          cancelButton:
            "text-foreground h-9 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold transition-[transform,background-color] hover:bg-white/15 active:scale-95",
          closeButton: "hidden",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
