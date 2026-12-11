"use client";

import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PriorityMarker, StatusIndicator } from "@/components/alert-indicators";
import { AppShell } from "@/components/app-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useAlert, useUpdateAlertStatus } from "@/hooks/use-alerts";
import { ApiError } from "@/lib/api";
import { type AlertStatus } from "@/types/alert";
import { formatIndianPhone, getInitials } from "@/types/contact";

export default function AlertDetailPage() {
  const params = useParams<{ id: string }>();
  const parsedId = Number(params.id);
  const validId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const { data: alert, isLoading, isError, error, refetch } = useAlert(validId);
  const updateStatus = useUpdateAlertStatus();

  const [pendingAction, setPendingAction] = useState<
    Extract<AlertStatus, "RESOLVED" | "CANCELLED"> | null
  >(null);

  const handleConfirmStatusChange = async () => {
    if (!alert || !pendingAction) {
      return;
    }
    try {
      await updateStatus.mutateAsync({ id: alert.id, status: pendingAction });
      toast.success(
        pendingAction === "RESOLVED"
          ? "Marked as resolved."
          : "Marked as false alarm."
      );
      setPendingAction(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not update alert status. Try again."
      );
    }
  };

  return (
    <AppShell title="Alert details">
      <div className="space-y-6">
        <Link
          href="/history"
          className="inline-flex min-h-[44px] items-center gap-2 text-[15px] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] rounded sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to history</span>
        </Link>

        {/* Invalid ID */}
        {validId === null && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-[17px] font-semibold">Alert not found</p>
            <p className="mt-1 text-[15px] text-[var(--text-muted)]">
              That alert link is invalid. Return to history to open a saved alert.
            </p>
            <div className="mt-4">
              <Link
                href="/history"
                className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[var(--border)] px-4 text-[15px] font-medium hover:bg-[var(--surface-raised)]"
              >
                Back to history
              </Link>
            </div>
          </div>
        )}

        {/* Loading State */}
        {validId !== null && isLoading && (
          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]" aria-busy="true">
            <div className="space-y-4">
              <div className="h-44 animate-pulse rounded-[10px] border border-[var(--border)] bg-[var(--surface)]" />
              <div className="h-36 animate-pulse rounded-[10px] bg-[var(--surface)]" />
            </div>
            <div className="h-48 animate-pulse rounded-[10px] bg-[var(--surface)]" />
          </div>
        )}

        {/* Error State */}
        {validId !== null && !isLoading && isError && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-[17px] font-semibold">Could not load alert</p>
            <p className="mt-1 text-[15px] text-[var(--text-muted)]">
              {error instanceof ApiError
                ? error.message
                : "This alert does not exist or could not be loaded."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
              <Link
                href="/history"
                className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[var(--border)] px-4 text-[15px] font-medium hover:bg-[var(--surface-raised)]"
              >
                Back to history
              </Link>
            </div>
          </div>
        )}

        {/* Loaded Alert Details */}
        {alert && (
          <>
            {/* Top Summary & Actions */}
            <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-4">
                  <h2 className="text-[17px] font-semibold text-[var(--text)]">
                    {alert.categoryLabel}
                  </h2>
                  <PriorityMarker priority={alert.priority} />
                  <StatusIndicator status={alert.status} />
                </div>
                <p className="text-[13px] tabular-nums text-[var(--text-muted)]">
                  Created {new Date(alert.createdAt).toLocaleString()}
                </p>
              </div>

              {alert.status === "SENT" && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => setPendingAction("RESOLVED")}
                    disabled={updateStatus.isPending}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Mark as resolved
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => setPendingAction("CANCELLED")}
                    disabled={updateStatus.isPending}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Mark as false alarm
                  </Button>
                </div>
              )}
            </div>

            {/* Two-Column Content */}
            <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
              {/* Left: Message, Location, Notified Contacts */}
              <div className="min-w-0 space-y-6">
                <section
                  aria-label="Alert message and location"
                  className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
                >
                  <div>
                    <div className="text-[13px] font-medium text-[var(--text-muted)]">
                      Message
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--text)]">
                      {alert.message}
                    </p>
                  </div>

                  {alert.locationText && (
                    <div className="border-t border-[var(--border)] pt-4">
                      <div className="text-[13px] font-medium text-[var(--text-muted)]">
                        Location
                      </div>
                      <p className="mt-1 text-[15px] text-[var(--text)]">
                        {alert.locationText}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-[var(--border)] pt-4 text-[13px] tabular-nums text-[var(--text-muted)]">
                    Last updated {new Date(alert.updatedAt).toLocaleString()}
                  </div>
                </section>

                <section aria-labelledby="notified-contacts-heading" className="space-y-3">
                  <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2.5">
                    <h3 id="notified-contacts-heading" className="text-[17px] font-semibold">
                      Notified contacts
                    </h3>
                    <span className="text-[13px] tabular-nums text-[var(--text-muted)]">
                      {alert.recipients.length}
                    </span>
                  </div>

                  {alert.recipients.length === 0 ? (
                    <p className="text-[15px] text-[var(--text-muted)]">
                      No recipient records found for this alert.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border)]">
                      {alert.recipients.map((recipient, index) => (
                        <li
                          key={`${recipient.id}-${index}`}
                          className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--text)]">
                              {getInitials(recipient.contactName)}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[15px] font-medium text-[var(--text)]">
                                {recipient.contactName}
                              </div>
                              <div className="text-[13px] tabular-nums text-[var(--text-muted)]">
                                {recipient.contactRelationLabel}{" "}
                                {formatIndianPhone(recipient.contactPhone)}
                              </div>
                            </div>
                          </div>
                          <span className="pl-11 text-[13px] tabular-nums text-[var(--text-muted)] sm:pl-0">
                            {new Date(recipient.notifiedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Right: Activity Timeline */}
              <aside aria-labelledby="activity-timeline-heading" className="min-w-0 space-y-4">
                <div className="border-b border-[var(--border)] pb-2.5">
                  <h3 id="activity-timeline-heading" className="text-[17px] font-semibold">
                    Activity timeline
                  </h3>
                </div>

                {alert.activity && alert.activity.length > 0 ? (
                  <ol className="space-y-4">
                    {alert.activity.map((entry) => {
                      const isResolved =
                        entry.action === "STATUS_CHANGED" &&
                        entry.newStatus === "RESOLVED";
                      const isFalseAlarm =
                        entry.action === "STATUS_CHANGED" &&
                        entry.newStatus === "CANCELLED";

                      return (
                        <li key={entry.id} className="flex items-start gap-3">
                          <span className="mt-1 shrink-0">
                            {isResolved ? (
                              <CheckCircle2
                                className="h-4 w-4 text-[var(--green-text)]"
                                aria-hidden="true"
                              />
                            ) : isFalseAlarm ? (
                              <XCircle
                                className="h-4 w-4 text-[var(--text-muted)]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Clock
                                className="h-4 w-4 text-[var(--text-muted)]"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div
                              className={`text-[15px] font-medium ${
                                isResolved
                                  ? "text-[var(--green-text)]"
                                  : isFalseAlarm
                                    ? "text-[var(--text-muted)]"
                                    : "text-[var(--text)]"
                              }`}
                            >
                              {entry.label}
                            </div>
                            <time
                              dateTime={entry.createdAt}
                              className="block text-[13px] tabular-nums text-[var(--text-muted)]"
                            >
                              {new Date(entry.createdAt).toLocaleString()}
                            </time>
                            {entry.details && (
                              <p className="text-[13px] text-[var(--text-muted)] break-words">
                                {entry.details}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <ol className="space-y-4 text-[15px]">
                    <li className="flex items-start gap-3">
                      <Clock
                        className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-medium">Created</div>
                        <div className="text-[13px] tabular-nums text-[var(--text-muted)]">
                          {new Date(alert.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Clock
                        className="mt-1 h-4 w-4 shrink-0 text-[var(--amber-text)]"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-medium">Sent</div>
                      </div>
                    </li>
                    {alert.status === "RESOLVED" && (
                      <li className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-1 h-4 w-4 shrink-0 text-[var(--green-text)]"
                          aria-hidden="true"
                        />
                        <div>
                          <div className="font-medium text-[var(--green-text)]">
                            Resolved
                          </div>
                        </div>
                      </li>
                    )}
                    {alert.status === "CANCELLED" && (
                      <li className="flex items-start gap-3">
                        <XCircle
                          className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        <div>
                          <div className="font-medium text-[var(--text-muted)]">
                            False alarm
                          </div>
                        </div>
                      </li>
                    )}
                  </ol>
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction === "RESOLVED"
            ? "Mark as resolved"
            : "Mark as false alarm"
        }
        description={
          pendingAction === "RESOLVED"
            ? "Confirm that this emergency has been resolved. This cannot be undone."
            : "Mark this alert as a false alarm. This cannot be undone."
        }
        confirmLabel={
          pendingAction === "RESOLVED"
            ? "Mark as resolved"
            : "Mark as false alarm"
        }
        cancelLabel="Cancel"
        variant={pendingAction === "CANCELLED" ? "danger" : "default"}
        isLoading={updateStatus.isPending}
        onConfirm={() => {
          void handleConfirmStatusChange();
        }}
        onCancel={() => setPendingAction(null)}
      />
    </AppShell>
  );
}
