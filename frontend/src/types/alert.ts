export type EmergencyCategory =
  | "MEDICAL"
  | "FIRE"
  | "ACCIDENT"
  | "HARASSMENT"
  | "NATURAL_DISASTER"
  | "THEFT"
  | "OTHER";

export type AlertStatus = "CREATED" | "SENT" | "RESOLVED" | "CANCELLED";

export interface CategoryMeta {
  value: EmergencyCategory;
  label: string;
  priority: 1 | 2 | 3 | 4;
  priorityLabel: "P1" | "P2" | "P3" | "P4";
  description: string;
  badgeVariant: "danger" | "warning" | "info" | "neutral";
  accentColor: string;
}

export const CATEGORY_LIST: ReadonlyArray<CategoryMeta> = [
  {
    value: "MEDICAL",
    label: "Medical",
    priority: 1,
    priorityLabel: "P1",
    description: "Injury, illness, someone unwell",
    badgeVariant: "danger",
    accentColor: "var(--sos)",
  },
  {
    value: "FIRE",
    label: "Fire",
    priority: 1,
    priorityLabel: "P1",
    description: "Active fire, heavy smoke, or gas leak",
    badgeVariant: "danger",
    accentColor: "var(--sos)",
  },
  {
    value: "ACCIDENT",
    label: "Accident",
    priority: 2,
    priorityLabel: "P2",
    description: "Road collision, fall, or physical injury",
    badgeVariant: "warning",
    accentColor: "var(--amber)",
  },
  {
    value: "HARASSMENT",
    label: "Harassment or Threat",
    priority: 2,
    priorityLabel: "P2",
    description: "Feeling unsafe, followed, or threatened",
    badgeVariant: "warning",
    accentColor: "var(--amber)",
  },
  {
    value: "NATURAL_DISASTER",
    label: "Natural Disaster",
    priority: 2,
    priorityLabel: "P2",
    description: "Flood, storm, earthquake, or evacuation",
    badgeVariant: "warning",
    accentColor: "var(--amber)",
  },
  {
    value: "THEFT",
    label: "Theft or Robbery",
    priority: 3,
    priorityLabel: "P3",
    description: "Break-in, snatching, or stolen property",
    badgeVariant: "info",
    accentColor: "var(--blue)",
  },
  {
    value: "OTHER",
    label: "Other",
    priority: 4,
    priorityLabel: "P4",
    description: "Any other urgent situation needing help",
    badgeVariant: "neutral",
    accentColor: "var(--text-muted)",
  },
];

export interface AlertRecipient {
  id: number;
  contactName: string;
  contactPhone: string;
  contactRelation: string;
  contactRelationLabel: string;
  notifiedAt: string;
}

export interface AlertActivity {
  id: number;
  action: string;
  label: string;
  oldStatus: AlertStatus | null;
  newStatus: AlertStatus | null;
  details: string | null;
  createdAt: string;
}

export interface Alert {
  id: number;
  category: EmergencyCategory;
  categoryLabel: string;
  priority: number;
  message: string;
  locationText: string | null;
  status: AlertStatus;
  createdAt: string;
  updatedAt: string;
  recipients: AlertRecipient[];
  activity?: AlertActivity[];
}

export interface CreateAlertPayload {
  category: EmergencyCategory;
  message: string;
  locationText?: string;
  force: boolean;
}

export type AlertSortOption = "newest" | "oldest" | "priority";

export interface AlertListParams {
  sort?: AlertSortOption;
  category?: EmergencyCategory | "";
  status?: AlertStatus | "";
  search?: string;
  page?: number;
  size?: number;
}

export interface PagedAlerts {
  items: Alert[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface LastAlertSummary {
  id: number;
  category: EmergencyCategory;
  categoryLabel: string;
  priority: number;
  status: AlertStatus;
  createdAt: string;
}

export interface CategoryCount {
  category: EmergencyCategory;
  label: string;
  count: number;
}

export interface StatusCount {
  status: AlertStatus;
  count: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface StatsSummary {
  totalAlerts: number;
  alertsThisMonth: number;
  contactCount: number;
  lastAlert: LastAlertSummary | null;
  byCategory: CategoryCount[];
  byStatus: StatusCount[];
  last30Days: DailyCount[];
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) {
    return "just now";
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return diffMinutes === 1 ? "1 minute ago" : `${diffMinutes} minutes ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;
  }
  return date.toLocaleDateString();
}

export function getPriorityLabel(priority: number): string {
  switch (priority) {
    case 1:
      return "Critical";
    case 2:
      return "High";
    case 3:
      return "Medium";
    default:
      return "Low";
  }
}

export function getPriorityColor(priority: number): string {
  switch (priority) {
    case 1:
      return "var(--sos)";
    case 2:
      return "var(--amber)";
    case 3:
      return "var(--blue)";
    default:
      return "var(--text-muted)";
  }
}

export function getStatusLabel(status: AlertStatus): string {
  switch (status) {
    case "SENT":
      return "Sent";
    case "RESOLVED":
      return "Resolved";
    case "CANCELLED":
      return "False alarm";
    case "CREATED":
    default:
      return "Created";
  }
}

export function getStatusDotColor(status: AlertStatus): string {
  switch (status) {
    case "SENT":
      return "var(--amber)";
    case "RESOLVED":
      return "var(--green)";
    case "CANCELLED":
    case "CREATED":
    default:
      return "var(--text-muted)";
  }
}

export function formatWaitDuration(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  const totalMinutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (totalMinutes < 1) {
    return "< 1m";
  }
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function getPriorityBadgeVariant(
  priority: number
): "danger" | "warning" | "info" | "neutral" {
  switch (priority) {
    case 1:
      return "danger";
    case 2:
      return "warning";
    case 3:
      return "info";
    default:
      return "neutral";
  }
}

export function getStatusBadgeVariant(
  status: AlertStatus
): "neutral" | "info" | "success" {
  switch (status) {
    case "SENT":
      return "info";
    case "RESOLVED":
      return "success";
    case "CREATED":
    case "CANCELLED":
    default:
      return "neutral";
  }
}

export function getCategoryMeta(category: EmergencyCategory): CategoryMeta {
  return (
    CATEGORY_LIST.find((item) => item.value === category) ??
    CATEGORY_LIST[CATEGORY_LIST.length - 1]
  );
}
