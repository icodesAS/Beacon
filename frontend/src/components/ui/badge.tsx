import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "success" | "warning" | "info" | "danger";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    "bg-[var(--surface-raised)] text-[var(--text-muted)] border-[var(--border)]",
  success:
    "bg-[var(--surface-raised)] text-[var(--green-text)] border-[var(--border)]",
  warning:
    "bg-[var(--surface-raised)] text-[var(--amber-text)] border-[var(--border)]",
  info: "bg-[var(--surface-raised)] text-[var(--blue-text)] border-[var(--border)]",
  danger:
    "bg-[var(--surface-raised)] text-[var(--sos-text)] border-[var(--border)]",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[13px] font-medium leading-tight",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
