import { badgeClasses, dotClasses, type StateKey } from "~/lib/status";
import { cn } from "~/lib/utils";

interface StatusBadgeProps {
  state: StateKey;
  label: string;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({ state, label, size = "md", className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        badgeClasses[state],
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", dotClasses[state])} />
      {label}
    </span>
  );
}
