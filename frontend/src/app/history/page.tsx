"use client";

import { ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PriorityMarker, StatusIndicator } from "@/components/alert-indicators";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadAlertsCsv, useAlerts } from "@/hooks/use-alerts";
import { ApiError } from "@/lib/api";
import {
  CATEGORY_LIST,
  formatRelativeTime,
  type AlertSortOption,
  type AlertStatus,
  type EmergencyCategory,
} from "@/types/alert";

const STATUS_OPTIONS: ReadonlyArray<{ value: AlertStatus; label: string }> = [
  { value: "SENT", label: "Sent" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CANCELLED", label: "False alarm" },
  { value: "CREATED", label: "Created" },
];

const PAGE_SIZE = 10;

export default function HistoryPage() {
  const router = useRouter();
  const [category, setCategory] = useState<EmergencyCategory | "">("");
  const [status, setStatus] = useState<AlertStatus | "">("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<AlertSortOption>("newest");
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);

  const hasFilters = Boolean(category || status || search.trim());

  const { data, isLoading, isError, error, refetch } = useAlerts({
    category,
    status,
    search,
    sort,
    page,
    size: PAGE_SIZE,
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadAlertsCsv({ category, status, search, sort });
      toast.success("CSV exported.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not export CSV. Check your connection and try again."
      );
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = () => {
    setCategory("");
    setStatus("");
    setSearch("");
    setSort("newest");
    setPage(0);
  };

  const items = data?.items ?? [];
  const totalItems = data?.totalItems ?? 0;
  const totalPages = data?.totalPages ?? 0;

  return (
    <AppShell title="History">
      <div className="space-y-5">
        {/* Single-Row Toolbar */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search message or location"
              aria-label="Search alert history"
              className="h-10 pl-9 pr-9"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(0);
                }}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as EmergencyCategory | "");
                setPage(0);
              }}
              className="h-10 rounded-[6px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-[13px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <option value="">All categories</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as AlertStatus | "");
                setPage(0);
              }}
              className="h-10 rounded-[6px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-[13px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort alerts"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as AlertSortOption);
                setPage(0);
              }}
              className="h-10 rounded-[6px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-[13px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Highest priority</option>
            </select>

            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExportCsv()}
              disabled={exporting}
              className="h-10 px-3 text-[13px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{exporting ? "Exporting..." : "Export CSV"}</span>
            </Button>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={clearFilters}
                className="h-10 px-3 text-[13px]"
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div
            className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]"
            aria-busy="true"
            aria-label="Loading alert history"
          >
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="h-4 w-28 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                <div className="h-4 w-24 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                <div className="hidden h-4 w-56 animate-pulse rounded-[6px] bg-[var(--surface-raised)] sm:block" />
                <div className="h-4 w-16 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-[15px] font-medium">Could not load alert history</p>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              {error instanceof ApiError
                ? error.message
                : "Check your connection and try again."}
            </p>
            <div className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => void refetch()}
                className="min-h-[44px] sm:min-h-[38px]"
              >
                Try again
              </Button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && items.length === 0 && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-6 py-10">
            <p className="text-[17px] font-semibold">
              {hasFilters ? "No alerts match these filters" : "No alerts yet"}
            </p>
            <p className="mt-1 text-[15px] text-[var(--text-muted)]">
              {hasFilters
                ? "Clear one or more filters to view your saved alert records."
                : "When you trigger an SOS alert, it will appear here."}
            </p>
            <div className="mt-5">
              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                  className="min-h-[44px] sm:min-h-[40px]"
                >
                  Clear filters
                </Button>
              ) : (
                <Link
                  href="/sos"
                  className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[var(--sos)] px-4 text-[15px] font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
                >
                  Send SOS
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Dense Table (Desktop) + Hairline List (Phone) */}
        {!isLoading && !isError && items.length > 0 && (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[13px] font-medium text-[var(--text-muted)]">
                    <th className="h-10 px-4 font-medium">Time</th>
                    <th className="h-10 px-4 font-medium">Category</th>
                    <th className="h-10 px-4 font-medium">Priority</th>
                    <th className="h-10 px-4 font-medium">Status</th>
                    <th className="h-10 px-4 font-medium">Message</th>
                    <th className="h-10 px-4 text-right font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[15px]">
                  {items.map((alert) => {
                    const exactDate = new Date(alert.createdAt).toLocaleString();
                    return (
                      <tr
                        key={alert.id}
                        onClick={() => router.push(`/history/${alert.id}`)}
                        className="h-11 cursor-pointer transition-colors hover:bg-[var(--surface-raised)]"
                      >
                        <td
                          title={exactDate}
                          className="whitespace-nowrap px-4 py-2 text-[13px] tabular-nums text-[var(--text-muted)]"
                        >
                          {formatRelativeTime(alert.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 font-medium text-[var(--text)]">
                          {alert.categoryLabel}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2">
                          <PriorityMarker priority={alert.priority} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-2">
                          <StatusIndicator status={alert.status} />
                        </td>
                        <td className="max-w-[320px] truncate px-4 py-2 text-[var(--text-muted)]">
                          {alert.message}
                        </td>
                        <td
                          className="whitespace-nowrap px-4 py-2 text-right text-[13px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link
                            href={`/history/${alert.id}`}
                            className="font-medium text-[var(--text)] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] rounded"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phone Cards (Hairline-divided inside single box) */}
            <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] md:hidden">
              {items.map((alert) => (
                <Link
                  key={alert.id}
                  href={`/history/${alert.id}`}
                  className="block px-4 py-3.5 transition-colors hover:bg-[var(--surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--blue)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-medium text-[var(--text)]">
                      {alert.categoryLabel}
                    </span>
                    <span
                      title={new Date(alert.createdAt).toLocaleString()}
                      className="text-[13px] tabular-nums text-[var(--text-muted)]"
                    >
                      {formatRelativeTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[15px] text-[var(--text-muted)]">
                    {alert.message}
                  </p>
                  <div className="mt-2.5 flex items-center gap-4">
                    <PriorityMarker priority={alert.priority} />
                    <StatusIndicator status={alert.status} />
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] tabular-nums text-[var(--text-muted)]">
                Showing {page * PAGE_SIZE + 1}–
                {Math.min((page + 1) * PAGE_SIZE, totalItems)} of {totalItems}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <span className="px-2 text-[13px] tabular-nums text-[var(--text-muted)]">
                  Page {page + 1} of {Math.max(1, totalPages)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
