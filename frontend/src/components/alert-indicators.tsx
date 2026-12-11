import {
  getPriorityColor,
  getPriorityLabel,
  getStatusDotColor,
  getStatusLabel,
  type AlertStatus,
} from "@/types/alert";

export function PriorityMarker({ priority }: { priority: number }) {
  const color = getPriorityColor(priority);
  const label = getPriorityLabel(priority);

  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text)]">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

export function StatusIndicator({ status }: { status: AlertStatus }) {
  const color = getStatusDotColor(status);
  const label = getStatusLabel(status);

  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text)]">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
