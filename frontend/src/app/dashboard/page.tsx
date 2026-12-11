"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { PriorityMarker } from "@/components/alert-indicators";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useContacts } from "@/hooks/use-contacts";
import {
  useNeedsAttention,
  useStatsSummary,
  useUpdateAlertStatus,
} from "@/hooks/use-alerts";
import { ApiError } from "@/lib/api";
import {
  formatRelativeTime,
  formatWaitDuration,
  getPriorityColor,
  getStatusLabel,
  type AlertStatus,
  type EmergencyCategory,
} from "@/types/alert";
import { formatIndianPhone, getInitials } from "@/types/contact";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const CATEGORY_ORDER: EmergencyCategory[] = [
  "MEDICAL",
  "FIRE",
  "ACCIDENT",
  "HARASSMENT",
  "NATURAL_DISASTER",
  "THEFT",
  "OTHER",
];

function SosArcButton({ disabled }: { disabled: boolean }) {
  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      {/* Outer concentric signal arc ring */}
      <svg
        viewBox="0 0 112 112"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-28 w-28"
      >
        <circle
          cx="56"
          cy="56"
          r="54"
          stroke={disabled ? "var(--border)" : "var(--sos)"}
          strokeOpacity={disabled ? "1" : "0.35"}
          strokeWidth="1.5"
          strokeDasharray="60 12 28 12"
        />
        <circle
          cx="56"
          cy="56"
          r="48"
          stroke={disabled ? "var(--border)" : "var(--sos)"}
          strokeOpacity={disabled ? "0.7" : "0.55"}
          strokeWidth="1.5"
          strokeDasharray="110 14 40 14"
        />
      </svg>

      {disabled ? (
        <span className="flex h-[84px] w-[84px] items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)] text-[15px] font-semibold text-[var(--text-muted)]">
          SOS
        </span>
      ) : (
        <Link
          href="/sos"
          className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-[var(--sos)] text-center text-[15px] font-semibold leading-tight text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          Send SOS
        </Link>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const isClient = useIsClient();
  const [resolvingId, setResolvingId] = useState<number | null>(null);

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrObj,
    refetch: refetchStats,
  } = useStatsSummary();

  const {
    data: attentionAlerts = [],
    isLoading: attentionLoading,
    isError: attentionError,
    error: attentionErrObj,
    refetch: refetchAttention,
  } = useNeedsAttention(5);

  const {
    data: contacts = [],
    isLoading: contactsLoading,
    isError: contactsError,
    refetch: refetchContacts,
  } = useContacts();

  const updateStatus = useUpdateAlertStatus();

  const handleResolveInline = async (alertId: number) => {
    setResolvingId(alertId);
    try {
      await updateStatus.mutateAsync({ id: alertId, status: "RESOLVED" });
      toast.success("Marked as resolved.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not mark alert as resolved. Try again."
      );
    } finally {
      setResolvingId(null);
    }
  };

  const contactCount = stats?.contactCount ?? contacts.length;
  const hasContacts = contactCount > 0;

  // Build plain summary sentence without metric boxes
  const summarySentence = (() => {
    if (!stats) {
      return null;
    }
    if (stats.totalAlerts === 0) {
      return "No alerts recorded yet.";
    }
    const totalWord = stats.totalAlerts === 1 ? "alert" : "alerts";
    const monthPart =
      stats.alertsThisMonth === 0 ? "none this month" : `${stats.alertsThisMonth} this month`;
    const lastPart = stats.lastAlert
      ? ` The last one was ${stats.lastAlert.categoryLabel}, ${formatRelativeTime(stats.lastAlert.createdAt)}.`
      : "";
    return `${stats.totalAlerts} ${totalWord} in total, ${monthPart}.${lastPart}`;
  })();

  // Ordered status counts for single horizontal stacked bar
  const statusMap = new Map<AlertStatus, number>();
  for (const item of stats?.byStatus ?? []) {
    statusMap.set(item.status, item.count);
  }
  const sentCount = statusMap.get("SENT") ?? 0;
  const resolvedCount = statusMap.get("RESOLVED") ?? 0;
  const falseAlarmCount = statusMap.get("CANCELLED") ?? 0;
  const totalStatusCount = sentCount + resolvedCount + falseAlarmCount + (statusMap.get("CREATED") ?? 0);

  const categoryMap = new Map<EmergencyCategory, { label: string; count: number }>();
  for (const item of stats?.byCategory ?? []) {
    categoryMap.set(item.category, { label: item.label, count: item.count });
  }
  const orderedCategories = CATEGORY_ORDER.filter((cat) => categoryMap.has(cat)).map((cat) => ({
    category: cat,
    ...categoryMap.get(cat)!,
  }));
  const maxCategoryCount = Math.max(1, ...orderedCategories.map((c) => c.count));

  const visibleContacts = contacts.slice(0, 6);

  return (
    <AppShell title="Dashboard">
      <div className="space-y-8">
        {/* Top Two-Column Grid: Readiness + Open Alerts (left), Contacts Rail (right) */}
        <div className="grid gap-8 lg:grid-cols-[1fr_296px] lg:items-start">
          {/* Left Main Column */}
          <div className="min-w-0 space-y-6">
            {/* Readiness Panel (Boxed) */}
            <section
              aria-label="SOS readiness"
              className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
            >
              {statsLoading && contactsLoading ? (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center" aria-busy="true">
                  <div className="h-28 w-28 shrink-0 animate-pulse rounded-full bg-[var(--surface-raised)]" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-6 w-56 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                    <div className="h-4 w-72 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                  <SosArcButton disabled={!hasContacts} />

                  <div className="min-w-0 flex-1 space-y-2">
                    {hasContacts ? (
                      <>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--green)]"
                            aria-hidden="true"
                          />
                          <p className="text-[17px] font-semibold leading-snug tabular-nums">
                            Ready. {contactCount}{" "}
                            {contactCount === 1 ? "contact" : "contacts"} will be alerted.
                          </p>
                        </div>
                        <p className="text-[15px] text-[var(--text-muted)]">
                          Starts a 10-second countdown. You can cancel.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[17px] font-semibold leading-snug">
                          Add a contact to enable SOS
                        </p>
                        <p className="text-[15px] text-[var(--text-muted)]">
                          Starts a 10-second countdown. You can cancel.
                        </p>
                        <div className="pt-1">
                          <Link
                            href="/contacts"
                            className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[var(--text)] px-4 text-[15px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
                          >
                            Add contact
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Plain Summary Sentence (Unboxed) */}
            {statsLoading ? (
              <div className="h-5 w-80 max-w-full animate-pulse rounded-[6px] bg-[var(--surface)]" />
            ) : statsError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--border)] py-3 text-[15px]">
                <span className="text-[var(--text-muted)]">
                  {statsErrObj instanceof ApiError
                    ? statsErrObj.message
                    : "Could not load alert summary."}
                </span>
                <Button variant="outline" size="sm" onClick={() => void refetchStats()}>
                  Try again
                </Button>
              </div>
            ) : summarySentence ? (
              <p className="text-[15px] tabular-nums text-[var(--text-muted)]">
                {summarySentence}
              </p>
            ) : null}

            {/* Open Alerts Triage List (Boxed) */}
            <section
              aria-labelledby="open-alerts-heading"
              className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)]"
            >
              <div className="border-b border-[var(--border)] px-5 py-4">
                <h2
                  id="open-alerts-heading"
                  className="text-[17px] font-semibold leading-snug tabular-nums"
                >
                  {attentionLoading
                    ? "Open alerts"
                    : `Open alerts (${attentionAlerts.length})`}
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                  Alerts that are still open, most urgent first.
                </p>
              </div>

              {attentionLoading ? (
                <div className="divide-y divide-[var(--border)] px-5" aria-busy="true">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-4 w-36 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                        <div className="h-4 w-64 max-w-full animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                      </div>
                      <div className="h-8 w-28 shrink-0 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                    </div>
                  ))}
                </div>
              ) : attentionError ? (
                <div className="flex flex-col items-start gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[15px] text-[var(--text-muted)]">
                    {attentionErrObj instanceof ApiError
                      ? attentionErrObj.message
                      : "Could not load open alerts. Check your connection and try again."}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void refetchAttention()}
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Try again
                  </Button>
                </div>
              ) : attentionAlerts.length === 0 ? (
                <div className="px-5 py-6 text-[15px] text-[var(--text-muted)]">
                  <p className="font-medium text-[var(--text)]">No open alerts.</p>
                  <p className="mt-1 text-[13px]">
                    Alerts awaiting review will appear here until resolved.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {attentionAlerts.map((alert) => {
                    const barColor = getPriorityColor(alert.priority);
                    const isResolving = resolvingId === alert.id;
                    return (
                      <li
                        key={alert.id}
                        className="relative flex flex-col gap-3 py-3.5 pr-5 pl-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 left-0 w-[3px]"
                          style={{ backgroundColor: barColor }}
                        />

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-[15px] font-medium text-[var(--text)]">
                              {alert.categoryLabel}
                            </span>
                            <PriorityMarker priority={alert.priority} />
                            <span className="text-[13px] tabular-nums text-[var(--text-muted)]">
                              waiting {formatWaitDuration(alert.createdAt)}
                            </span>
                          </div>
                          <p className="truncate text-[15px] text-[var(--text-muted)]">
                            {alert.message}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Link
                            href={`/history/${alert.id}`}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[var(--border)] bg-transparent px-3 text-[13px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:min-h-[34px]"
                          >
                            View
                          </Link>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isResolving}
                            onClick={() => void handleResolveInline(alert.id)}
                            className="min-h-[44px] sm:min-h-[34px]"
                          >
                            {isResolving ? "Saving..." : "Mark as resolved"}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Contacts Rail (Unboxed, Hairline Dividers) */}
          <aside aria-labelledby="dashboard-contacts-heading" className="min-w-0">
            <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-3">
              <h2 id="dashboard-contacts-heading" className="text-[17px] font-semibold">
                Contacts
              </h2>
              <span className="text-[13px] tabular-nums text-[var(--text-muted)]">
                {contacts.length} of 10
              </span>
            </div>

            {contactsLoading ? (
              <div className="divide-y divide-[var(--border)]" aria-busy="true">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center gap-3 py-3">
                    <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[var(--surface)]" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-28 animate-pulse rounded-[6px] bg-[var(--surface)]" />
                      <div className="h-3.5 w-36 animate-pulse rounded-[6px] bg-[var(--surface)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : contactsError ? (
              <div className="space-y-3 py-4">
                <p className="text-[13px] text-[var(--text-muted)]">
                  Could not load contacts.
                </p>
                <Button variant="outline" size="sm" onClick={() => void refetchContacts()}>
                  Try again
                </Button>
              </div>
            ) : contacts.length === 0 ? (
              <div className="space-y-3 py-4">
                <p className="text-[15px] text-[var(--text-muted)]">
                  Add someone you trust before sending an SOS.
                </p>
                <Link
                  href="/contacts"
                  className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[var(--text)] underline underline-offset-4 hover:opacity-80"
                >
                  <span>Add contact</span>
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {visibleContacts.map((contact) => (
                  <li key={contact.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--text)]">
                      {getInitials(contact.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-[var(--text)]">
                        {contact.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--text-muted)]">
                        <span>{contact.relationLabel}</span>
                        <span className="tabular-nums">
                          {formatIndianPhone(contact.phone)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-[var(--border)] pt-3">
              <Link
                href="/contacts"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium text-[var(--text)] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] rounded sm:min-h-0"
              >
                <span>Manage contacts</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Bottom Activity Section (Unboxed, Hairline Separated) */}
        <section
          aria-labelledby="activity-heading"
          className="space-y-6 border-t border-[var(--border)] pt-7"
        >
          <div className="flex items-baseline justify-between">
            <h2 id="activity-heading" className="text-[17px] font-semibold">
              Activity
            </h2>
            <Link
              href="/history"
              className="text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] rounded"
            >
              View full history
            </Link>
          </div>

          {statsLoading ? (
            <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]" aria-busy="true">
              <div className="h-[220px] animate-pulse rounded-[10px] bg-[var(--surface)]" />
              <div className="h-[220px] animate-pulse rounded-[10px] bg-[var(--surface)]" />
            </div>
          ) : statsError || !stats ? (
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <p className="text-[15px] text-[var(--text-muted)]">
                Could not load activity charts. Try again to refresh.
              </p>
              <Button variant="outline" size="sm" onClick={() => void refetchStats()}>
                Try again
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr] lg:items-start">
                {/* 30-Day Activity Bar Chart */}
                <div className="min-w-0 space-y-3">
                  <h3 className="text-[15px] font-medium text-[var(--text)]">
                    Last 30 days
                  </h3>
                  <div className="h-[210px] w-full">
                    {isClient ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={stats.last30Days}
                          barCategoryGap="15%"
                          margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                        >
                          <CartesianGrid
                            stroke="var(--border)"
                            strokeDasharray="3 3"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="date"
                            tickLine={false}
                            axisLine={{ stroke: "var(--border)" }}
                            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                            minTickGap={28}
                            tickFormatter={(val: string) => {
                              const parsed = new Date(`${val}T00:00:00`);
                              return Number.isNaN(parsed.getTime())
                                ? val
                                : parsed.toLocaleDateString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                  });
                            }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                          />
                          <Tooltip
                            cursor={{ fill: "var(--surface-raised)", opacity: 0.6 }}
                            contentStyle={{
                              backgroundColor: "var(--surface)",
                              border: "1px solid var(--border)",
                              borderRadius: "6px",
                              color: "var(--text)",
                              fontSize: "13px",
                            }}
                            labelFormatter={(label) => {
                              const parsed = new Date(`${String(label)}T00:00:00`);
                              return Number.isNaN(parsed.getTime())
                                ? String(label)
                                : parsed.toLocaleDateString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  });
                            }}
                          />
                          <Bar
                            dataKey="count"
                            name="Alerts"
                            fill="var(--blue)"
                            minPointSize={2}
                            isAnimationActive={false}
                            radius={[3, 3, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full rounded-[6px] bg-[var(--surface)]" />
                    )}
                  </div>
                </div>

                {/* Category Proportion List (No Donut) */}
                <div className="min-w-0 space-y-3">
                  <h3 className="text-[15px] font-medium text-[var(--text)]">
                    Categories
                  </h3>
                  {orderedCategories.length === 0 ? (
                    <p className="text-[13px] text-[var(--text-muted)]">
                      Category counts will appear after your first alert.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {orderedCategories.map((item) => {
                        const widthPct = Math.round((item.count / maxCategoryCount) * 100);
                        return (
                          <li key={item.category} className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2 text-[13px]">
                              <span className="font-medium text-[var(--text)]">
                                {item.label}
                              </span>
                              <span className="tabular-nums text-[var(--text-muted)]">
                                {item.count}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-raised)]">
                              <div
                                className="h-full rounded-full bg-[var(--text-muted)]"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Single Horizontal Stacked Status Bar */}
              <div className="space-y-2.5 border-t border-[var(--border)] pt-5">
                <h3 className="text-[15px] font-medium text-[var(--text)]">
                  Status split
                </h3>

                {totalStatusCount === 0 ? (
                  <p className="text-[13px] text-[var(--text-muted)]">
                    No status data yet.
                  </p>
                ) : (
                  <>
                    <div
                      className="flex h-2.5 w-full overflow-hidden rounded-[6px] bg-[var(--surface-raised)]"
                      role="img"
                      aria-label={`Sent ${sentCount}, Resolved ${resolvedCount}, False alarm ${falseAlarmCount}`}
                    >
                      {sentCount > 0 && (
                        <div
                          style={{
                            width: `${(sentCount / totalStatusCount) * 100}%`,
                            backgroundColor: "var(--amber)",
                          }}
                        />
                      )}
                      {resolvedCount > 0 && (
                        <div
                          style={{
                            width: `${(resolvedCount / totalStatusCount) * 100}%`,
                            backgroundColor: "var(--green)",
                          }}
                        />
                      )}
                      {falseAlarmCount > 0 && (
                        <div
                          style={{
                            width: `${(falseAlarmCount / totalStatusCount) * 100}%`,
                            backgroundColor: "var(--text-muted)",
                          }}
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[13px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: "var(--amber)" }}
                          aria-hidden="true"
                        />
                        <span>{getStatusLabel("SENT")}</span>
                        <span className="font-medium tabular-nums text-[var(--text)]">
                          {sentCount}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: "var(--green)" }}
                          aria-hidden="true"
                        />
                        <span>{getStatusLabel("RESOLVED")}</span>
                        <span className="font-medium tabular-nums text-[var(--text)]">
                          {resolvedCount}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: "var(--text-muted)" }}
                          aria-hidden="true"
                        />
                        <span>{getStatusLabel("CANCELLED")}</span>
                        <span className="font-medium tabular-nums text-[var(--text)]">
                          {falseAlarmCount}
                        </span>
                      </span>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
