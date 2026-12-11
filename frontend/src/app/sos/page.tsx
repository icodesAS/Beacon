"use client";

import { ArrowLeft, Check, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PriorityMarker } from "@/components/alert-indicators";
import { AppShell } from "@/components/app-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateAlert } from "@/hooks/use-alerts";
import { useContacts } from "@/hooks/use-contacts";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import { ApiError } from "@/lib/api";
import { SOS_TEMPLATES } from "@/lib/templates";
import { sosMessageSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LIST,
  type Alert,
  type CategoryMeta,
  type EmergencyCategory,
} from "@/types/alert";
import { formatIndianPhone, getInitials } from "@/types/contact";

type SosStep = "category" | "message" | "review" | "success";

const COUNTDOWN_SECONDS = 10;
const RING_RADIUS = 72;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function SosPage() {
  const {
    data: contacts = [],
    isLoading: contactsLoading,
    isError: contactsError,
    error: contactsErrObj,
    refetch: refetchContacts,
  } = useContacts();
  const createAlert = useCreateAlert();

  const [step, setStep] = useState<SosStep>("category");
  const [selectedCategory, setSelectedCategory] =
    useState<EmergencyCategory | null>(null);
  const [message, setMessage] = useState("");
  const [locationText, setLocationText] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    message?: string;
    locationText?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [sentAlert, setSentAlert] = useState<Alert | null>(null);

  const isSubmittingRef = useRef(false);
  const countdownRef = useRef<HTMLDivElement>(null);

  useFocusTrap(isCountingDown, countdownRef);

  const selectedMeta: CategoryMeta | undefined = CATEGORY_LIST.find(
    (c) => c.value === selectedCategory
  );

  const submitAlert = useCallback(
    async (force: boolean) => {
      if (!selectedCategory || isSubmittingRef.current) {
        return;
      }
      isSubmittingRef.current = true;
      setSubmitError(null);

      try {
        const created = await createAlert.mutateAsync({
          category: selectedCategory,
          message: message.trim(),
          locationText: locationText.trim() || undefined,
          force,
        });
        setDuplicateOpen(false);
        setSentAlert(created);
        setStep("success");
        toast.success("SOS sent (simulated).");
      } catch (err) {
        if (
          err instanceof ApiError &&
          err.status === 409 &&
          err.code === "DUPLICATE_RECENT_ALERT"
        ) {
          setDuplicateOpen(true);
        } else if (err instanceof ApiError) {
          setSubmitError(err.message);
        } else {
          setSubmitError("Could not send SOS. Check your connection and try again.");
        }
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [createAlert, locationText, message, selectedCategory]
  );

  const cancelCountdown = useCallback(() => {
    setIsCountingDown(false);
    setCountdown(COUNTDOWN_SECONDS);
  }, []);

  useEffect(() => {
    if (!isCountingDown) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancelCountdown();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancelCountdown, isCountingDown]);

  useEffect(() => {
    if (!isCountingDown) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (countdown <= 1) {
        setIsCountingDown(false);
        setCountdown(COUNTDOWN_SECONDS);
        void submitAlert(false);
      } else {
        setCountdown((prev) => prev - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [countdown, isCountingDown, submitAlert]);

  const handleSelectCategory = (category: EmergencyCategory) => {
    setSelectedCategory(category);
    setFieldErrors({});
    setSubmitError(null);
    setStep("message");
  };

  const handleGoToReview = () => {
    const parsed = sosMessageSchema.safeParse({
      message,
      locationText,
    });
    if (!parsed.success) {
      const nextErrors: { message?: string; locationText?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "message") {
          nextErrors.message = issue.message;
        }
        if (issue.path[0] === "locationText") {
          nextErrors.locationText = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setStep("review");
  };

  const handleStartCountdown = () => {
    if (contacts.length === 0 || !selectedCategory) {
      return;
    }
    setSubmitError(null);
    setCountdown(COUNTDOWN_SECONDS);
    setIsCountingDown(true);
  };

  const handleReset = () => {
    setStep("category");
    setSelectedCategory(null);
    setMessage("");
    setLocationText("");
    setFieldErrors({});
    setSubmitError(null);
    setSentAlert(null);
  };

  const templates = selectedCategory ? SOS_TEMPLATES[selectedCategory] : [];
  const trimmedLength = message.trim().length;
  const strokeDashoffset =
    RING_CIRCUMFERENCE * (1 - countdown / COUNTDOWN_SECONDS);

  return (
    <AppShell title="Send SOS">
      <div className="max-w-2xl space-y-6">
        {/* Loading Contacts */}
        {contactsLoading && (
          <div
            className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]"
            aria-busy="true"
            aria-label="Loading contacts"
          >
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex items-center justify-between px-5 py-4">
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                  <div className="h-3.5 w-52 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                </div>
                <div className="h-4 w-16 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
              </div>
            ))}
          </div>
        )}

        {/* Contacts Error */}
        {!contactsLoading && contactsError && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-[15px] font-medium">
              Could not load contacts before sending SOS
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              {contactsErrObj instanceof ApiError
                ? contactsErrObj.message
                : "Check your connection and try again."}
            </p>
            <div className="mt-4">
              <Button variant="outline" onClick={() => void refetchContacts()}>
                Try again
              </Button>
            </div>
          </div>
        )}

        {/* Blocked: No Contacts Saved */}
        {!contactsLoading && !contactsError && contacts.length === 0 && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-[17px] font-semibold">Add a contact to enable SOS</h2>
            <p className="mt-1.5 text-[15px] text-[var(--text-muted)]">
              You need at least one saved contact before you can send an SOS alert.
            </p>
            <div className="mt-5">
              <Link
                href="/contacts"
                className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[var(--text)] px-4 text-[15px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
              >
                Add contact
              </Link>
            </div>
          </div>
        )}

        {/* Guided Flow */}
        {!contactsLoading && !contactsError && contacts.length > 0 && (
          <>
            {step !== "success" && (
              <p className="text-[13px] tabular-nums text-[var(--text-muted)]">
                Step {step === "category" ? 1 : step === "message" ? 2 : 3} of 3
                {" — "}
                {step === "category"
                  ? "Choose emergency category"
                  : step === "message"
                    ? "Write alert message"
                    : "Review before sending"}
              </p>
            )}

            {/* Step 1: Category List (7 hairline rows, Medical & Fire first) */}
            {step === "category" && (
              <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
                {CATEGORY_LIST.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => handleSelectCategory(cat.value)}
                    className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[var(--surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--blue)] cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[15px] font-semibold text-[var(--text)]">
                        {cat.label}
                      </div>
                      <div className="text-[13px] text-[var(--text-muted)]">
                        {cat.description}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <PriorityMarker priority={cat.priority} />
                      <ChevronRight
                        className="h-4 w-4 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Step 2: Message & Optional Location */}
            {step === "message" && selectedMeta && (
              <div className="space-y-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-[17px] font-semibold">
                      {selectedMeta.label}
                    </h2>
                    <PriorityMarker priority={selectedMeta.priority} />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep("category")}
                    className="min-h-[44px] sm:min-h-[34px]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Change category</span>
                  </Button>
                </div>

                {/* Quick Templates */}
                <div className="space-y-2">
                  <Label>Suggested templates</Label>
                  <div className="flex flex-wrap gap-2">
                    {templates.map((tpl, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => {
                          setMessage(tpl);
                          setFieldErrors((prev) => ({
                            ...prev,
                            message: undefined,
                          }));
                        }}
                        className={cn(
                          "min-h-[40px] rounded-[6px] border px-3 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer",
                          message === tpl
                            ? "border-[var(--text)] bg-[var(--surface-raised)] text-[var(--text)]"
                            : "border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)]"
                        )}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="sos-message">Message</Label>
                    <span className="text-[13px] tabular-nums text-[var(--text-muted)]">
                      {trimmedLength}/300
                    </span>
                  </div>
                  <textarea
                    id="sos-message"
                    rows={4}
                    maxLength={300}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (fieldErrors.message) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          message: undefined,
                        }));
                      }
                    }}
                    placeholder="Describe what happened and how contacts can reach or help you"
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={
                      fieldErrors.message ? "sos-message-error" : undefined
                    }
                    className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2.5 text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] aria-[invalid=true]:border-[var(--sos)]"
                  />
                  {fieldErrors.message && (
                    <p id="sos-message-error" className="text-[13px] text-[var(--sos-text)]">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                {/* Optional Location */}
                <div className="space-y-1.5">
                  <Label htmlFor="sos-location">Location (optional)</Label>
                  <Input
                    id="sos-location"
                    maxLength={100}
                    value={locationText}
                    onChange={(e) => {
                      setLocationText(e.target.value);
                      if (fieldErrors.locationText) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          locationText: undefined,
                        }));
                      }
                    }}
                    placeholder="Landmark, street, or building"
                    aria-invalid={Boolean(fieldErrors.locationText)}
                    aria-describedby={
                      fieldErrors.locationText ? "sos-location-error" : undefined
                    }
                  />
                  {fieldErrors.locationText && (
                    <p id="sos-location-error" className="text-[13px] text-[var(--sos-text)]">
                      {fieldErrors.locationText}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("category")}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleGoToReview}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Review alert
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Plain Summary Review */}
            {step === "review" && selectedMeta && (
              <div className="space-y-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div>
                    <h2 className="text-[17px] font-semibold">Review alert</h2>
                    <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                      Starts a 10-second countdown before recording this alert.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep("message")}
                    className="min-h-[44px] sm:min-h-[34px]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Edit message</span>
                  </Button>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-[13px] text-[var(--sos-text)]"
                  >
                    {submitError}
                  </div>
                )}

                <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)] text-[15px]">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      Category
                    </dt>
                    <dd className="flex items-center gap-3 font-medium">
                      <span>{selectedMeta.label}</span>
                      <PriorityMarker priority={selectedMeta.priority} />
                    </dd>
                  </div>
                  <div className="space-y-1 py-3">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      Message
                    </dt>
                    <dd className="whitespace-pre-wrap text-[var(--text)]">
                      {message.trim()}
                    </dd>
                  </div>
                  {locationText.trim() && (
                    <div className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                      <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                        Location
                      </dt>
                      <dd className="text-[var(--text)]">{locationText.trim()}</dd>
                    </div>
                  )}
                </dl>

                <div className="space-y-2.5">
                  <div className="text-[13px] font-medium tabular-nums text-[var(--text-muted)]">
                    Contacts who will be alerted ({contacts.length})
                  </div>
                  <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {contacts.map((contact) => (
                      <li
                        key={contact.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-[15px]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-raised)] text-[12px] font-semibold text-[var(--text)]">
                            {getInitials(contact.name)}
                          </span>
                          <span className="truncate font-medium">
                            {contact.name}
                          </span>
                          <span className="hidden text-[13px] text-[var(--text-muted)] sm:inline">
                            {contact.relationLabel}
                          </span>
                        </div>
                        <span className="shrink-0 text-[13px] tabular-nums text-[var(--text-muted)]">
                          {formatIndianPhone(contact.phone)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("message")}
                    disabled={createAlert.isPending}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="lg"
                    onClick={handleStartCountdown}
                    disabled={createAlert.isPending}
                    className="min-h-[48px] min-w-[148px]"
                  >
                    {createAlert.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>Send SOS</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Success Screen */}
            {step === "success" && sentAlert && (
              <div className="space-y-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <div className="space-y-2 border-b border-[var(--border)] pb-5">
                  <div className="flex items-center gap-2.5 text-[var(--green-text)]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)]">
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-[17px] font-semibold text-[var(--text)]">
                      SOS sent (simulated)
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[13px] text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--text)]">
                      {sentAlert.categoryLabel}
                    </span>
                    <PriorityMarker priority={sentAlert.priority} />
                    <span className="tabular-nums">
                      {new Date(sentAlert.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-[13px] font-medium tabular-nums text-[var(--text-muted)]">
                    Notified contacts ({sentAlert.recipients.length})
                  </div>
                  <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {sentAlert.recipients.map((recipient, idx) => (
                      <li
                        key={`${recipient.id}-${idx}`}
                        className="flex items-center justify-between gap-3 py-3 text-[15px]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-raised)] text-[var(--green-text)]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-[var(--text)]">
                              {recipient.contactName}
                            </div>
                            <div className="text-[13px] tabular-nums text-[var(--text-muted)]">
                              {recipient.contactRelationLabel}{" "}
                              {formatIndianPhone(recipient.contactPhone)}
                            </div>
                          </div>
                        </div>
                        <span className="text-[13px] font-medium text-[var(--green-text)]">
                          Notified
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-4">
                  <Link
                    href={`/history/${sentAlert.id}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[var(--text)] px-4 text-[15px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:min-h-[40px]"
                  >
                    View alert
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[var(--border)] bg-transparent px-4 text-[15px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:min-h-[40px]"
                  >
                    Back to dashboard
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleReset}
                    className="min-h-[44px] sm:min-h-[40px]"
                  >
                    Send another
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 10-Second Calm Full-Screen Countdown Overlay */}
      {isCountingDown && (
        <div
          ref={countdownRef}
          role="dialog"
          aria-modal="true"
          aria-label="SOS countdown"
          tabIndex={-1}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#16181D] p-6 text-[#E8E9EC]"
        >
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              className="h-44 w-44 -rotate-90"
              viewBox="0 0 176 176"
              aria-hidden="true"
            >
              {/* Concentric outer signal arc */}
              <circle
                cx="88"
                cy="88"
                r="82"
                fill="none"
                stroke="#2C313A"
                strokeWidth="1.5"
                strokeDasharray="110 18 48 18"
              />
              {/* Track ring */}
              <circle
                cx="88"
                cy="88"
                r={RING_RADIUS}
                fill="none"
                stroke="#252932"
                strokeWidth="7"
              />
              {/* Active countdown arc */}
              <circle
                cx="88"
                cy="88"
                r={RING_RADIUS}
                fill="none"
                stroke="#D4304A"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-linear"
              />
            </svg>
            <span className="absolute text-[44px] font-bold leading-none tabular-nums">
              {countdown}
            </span>
          </div>

          <p
            aria-live="polite"
            className="mt-7 text-center text-[17px] font-semibold"
          >
            Sending SOS in {countdown}...
          </p>
          <p className="mt-1.5 text-center text-[15px] text-[#9A9FA9]">
            Press Cancel or Escape to stop. Nothing is sent yet.
          </p>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={cancelCountdown}
            className="mt-8 min-h-[52px] min-w-[200px] border-[#2C313A] bg-[#1D2026] text-[#E8E9EC] hover:bg-[#252932]"
          >
            Cancel
          </Button>

          <p className="mt-8 text-[13px] text-[#9A9FA9]">
            Simulation mode. No real messages are sent.
          </p>
        </div>
      )}

      {/* Duplicate Recent Alert Dialog */}
      <ConfirmDialog
        open={duplicateOpen}
        title="Similar alert sent recently"
        description="You sent a similar alert within the last 2 minutes. Send again anyway?"
        confirmLabel="Send anyway"
        cancelLabel="Go back"
        variant="danger"
        isLoading={createAlert.isPending}
        onConfirm={() => {
          void submitAlert(true);
        }}
        onCancel={() => {
          setDuplicateOpen(false);
        }}
      />
    </AppShell>
  );
}
