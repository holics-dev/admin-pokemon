import { cn } from "@/lib/utils"

type StatusColor = "green" | "red" | "yellow" | "gray"

const statusColors: Record<string, StatusColor> = {
  active: "green",
  approved: "green",
  completed: "green",
  confirmed: "green",
  resolved: "green",
  open: "green",
  ativas: "green",

  pending: "yellow",
  draft: "yellow",
  in_progress: "yellow",
  processing: "yellow",
  medium: "yellow",
  encerradas: "yellow",

  blocked: "red",
  rejected: "red",
  failed: "red",
  suspended: "red",
  cancelled: "red",
  urgent: "red",
  closed: "red",
  high: "red",

  inactive: "gray",
  expired: "gray",
  disabled: "gray",
  low: "gray",
}

const colorStyles: Record<StatusColor, string> = {
  green: "text-emerald-400 shadow-[inset_0_0_8px_rgba(16,185,129,0.2),0_1px_2px_rgba(0,0,0,0.3)] border-emerald-500/20",
  red: "text-red-400 shadow-[inset_0_0_8px_rgba(239,68,68,0.2),0_1px_2px_rgba(0,0,0,0.3)] border-red-500/20",
  yellow: "text-amber-400 shadow-[inset_0_0_8px_rgba(245,158,11,0.2),0_1px_2px_rgba(0,0,0,0.3)] border-amber-500/20",
  gray: "text-zinc-400 shadow-[inset_0_0_8px_rgba(113,113,122,0.15),0_1px_2px_rgba(0,0,0,0.3)] border-zinc-500/20",
}

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const color = statusColors[status] ?? "gray"
  const label = status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-lg border bg-[#1c1c21] px-3 py-1 text-xs font-medium",
        colorStyles[color],
        className,
      )}
    >
      {label}
    </span>
  )
}
