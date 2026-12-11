"use client";

import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ContactFormDialog } from "@/components/contact-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useContacts, useDeleteContact } from "@/hooks/use-contacts";
import { ApiError } from "@/lib/api";
import {
  formatIndianPhone,
  getInitials,
  type Contact,
} from "@/types/contact";

const MAX_CONTACTS = 10;

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);

  const trimmedSearch = search.trim();
  const allContactsQuery = useContacts("");
  const filteredContactsQuery = useContacts(trimmedSearch);
  const deleteContact = useDeleteContact();

  const activeQuery = trimmedSearch ? filteredContactsQuery : allContactsQuery;
  const contacts = activeQuery.data ?? [];
  const totalCount = allContactsQuery.data?.length ?? 0;
  const isAtLimit = totalCount >= MAX_CONTACTS;

  const openAddDialog = () => {
    setEditingContact(null);
    setFormOpen(true);
  };

  const openEditDialog = (contact: Contact) => {
    setEditingContact(contact);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingContact) {
      return;
    }
    try {
      await deleteContact.mutateAsync(deletingContact.id);
      toast.success("Contact deleted.");
      setDeletingContact(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not delete contact. Check your connection and try again."
      );
    }
  };

  return (
    <AppShell title="Contacts">
      <div className="space-y-6">
        {/* Toolbar: Search, Count, Add contact */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or phone"
              aria-label="Search contacts"
              className="pl-9 pr-10"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <span
              className="text-[13px] font-medium tabular-nums text-[var(--text-muted)]"
              aria-label={`${totalCount} of ${MAX_CONTACTS} contacts saved`}
            >
              {totalCount} of {MAX_CONTACTS} saved
            </span>

            <Button
              type="button"
              variant="primary"
              onClick={openAddDialog}
              disabled={isAtLimit}
              className="min-h-[44px] sm:min-h-[40px]"
              title={
                isAtLimit
                  ? "Maximum of 10 contacts reached"
                  : "Add contact"
              }
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add contact</span>
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {activeQuery.isLoading && (
          <div
            className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]"
            aria-busy="true"
            aria-label="Loading contacts"
          >
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-[var(--surface-raised)]" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-32 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                    <div className="h-3.5 w-24 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
                  </div>
                </div>
                <div className="h-8 w-20 animate-pulse rounded-[6px] bg-[var(--surface-raised)]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!activeQuery.isLoading && activeQuery.isError && (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-[15px] font-medium text-[var(--text)]">
              Could not load contacts
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              {activeQuery.error instanceof ApiError
                ? activeQuery.error.message
                : "Check your connection and try again."}
            </p>
            <div className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => void activeQuery.refetch()}
                className="min-h-[44px] sm:min-h-0"
              >
                Try again
              </Button>
            </div>
          </div>
        )}

        {/* Empty State: No Contacts */}
        {!activeQuery.isLoading &&
          !activeQuery.isError &&
          contacts.length === 0 &&
          !trimmedSearch && (
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-6 py-10">
              <p className="text-[17px] font-semibold">No contacts yet</p>
              <p className="mt-1 max-w-md text-[15px] text-[var(--text-muted)]">
                Add up to 10 people who should be notified when you send an SOS alert.
              </p>
              <div className="mt-5">
                <Button
                  type="button"
                  variant="primary"
                  onClick={openAddDialog}
                  className="min-h-[44px] sm:min-h-0"
                >
                  Add contact
                </Button>
              </div>
            </div>
          )}

        {/* Empty State: No Search Matches */}
        {!activeQuery.isLoading &&
          !activeQuery.isError &&
          contacts.length === 0 &&
          trimmedSearch.length > 0 && (
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-6 py-8">
              <p className="text-[15px] font-medium">No matching contacts</p>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Clear the search box to see all saved contacts.
              </p>
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSearch("")}
                  className="min-h-[44px] sm:min-h-0"
                >
                  Clear search
                </Button>
              </div>
            </div>
          )}

        {/* Contacts List */}
        {!activeQuery.isLoading &&
          !activeQuery.isError &&
          contacts.length > 0 && (
            <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:grid sm:grid-cols-[minmax(150px,1.2fr)_110px_1fr] sm:items-center sm:gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)] text-[13px] font-semibold text-[var(--text)]">
                        {getInitials(contact.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-medium text-[var(--text)]">
                          {contact.name}
                        </div>
                        <div className="text-[13px] text-[var(--text-muted)] sm:hidden">
                          {contact.relationLabel}
                        </div>
                        <div className="text-[13px] tabular-nums text-[var(--text-muted)] sm:hidden">
                          {formatIndianPhone(contact.phone)}
                        </div>
                      </div>
                    </div>

                    <div className="hidden text-[13px] text-[var(--text-muted)] sm:block">
                      {contact.relationLabel}
                    </div>
                    <div className="hidden text-[15px] tabular-nums text-[var(--text-muted)] sm:block">
                      {formatIndianPhone(contact.phone)}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(contact)}
                      aria-label={`Edit ${contact.name}`}
                      className="h-11 w-11 p-0 sm:h-9 sm:w-9"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingContact(contact)}
                      aria-label={`Delete ${contact.name}`}
                      className="h-11 w-11 p-0 text-[var(--text-muted)] hover:text-[var(--sos-text)] sm:h-9 sm:w-9"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      <ContactFormDialog
        open={formOpen}
        contact={editingContact}
        onClose={() => {
          setFormOpen(false);
          setEditingContact(null);
        }}
      />

      <ConfirmDialog
        open={deletingContact !== null}
        title="Delete contact"
        description={
          deletingContact
            ? `Remove ${deletingContact.name} from your emergency contacts? Past alert records keep their notified contact snapshot.`
            : ""
        }
        confirmLabel="Delete contact"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={deleteContact.isPending}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onCancel={() => setDeletingContact(null)}
      />
    </AppShell>
  );
}
