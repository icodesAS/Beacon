"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronUp,
  Clock,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { BeaconMark } from "@/components/beacon-mark";
import { cn } from "@/lib/utils";
import { getInitials } from "@/types/contact";

interface AppShellProps {
  title: string;
  children: ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/history", label: "History", icon: Clock },
];

export function AppShell({ title, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]" aria-busy="true">
        <div className="hidden md:block md:w-[232px] md:shrink-0 md:border-r md:border-[var(--border)] md:bg-[var(--surface)]" />
        <div className="flex-1 px-6 py-8">
          <div className="mx-auto max-w-[1080px] space-y-6">
            <div className="h-7 w-40 animate-pulse rounded-[6px] bg-[var(--surface)]" />
            <div className="h-40 animate-pulse rounded-[10px] border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-48 animate-pulse rounded-[10px] border border-[var(--border)] bg-[var(--surface)]" />
          </div>
        </div>
      </div>
    );
  }

  const isDark = !mounted || resolvedTheme === "dark";
  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
    setMenuOpen(false);
  };

  const initials = getInitials(user.fullName);

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[232px] md:shrink-0 md:flex-col md:border-r md:border-[var(--border)] md:bg-[var(--surface)]">
        <div className="px-4 pt-5 pb-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 rounded-[6px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <BeaconMark className="h-6 w-6 text-[var(--text)]" />
            <span className="text-[17px] font-semibold tracking-tight">
              Beacon
            </span>
          </Link>

          <Link
            href="/sos"
            className="mt-4 flex h-10 w-full items-center justify-center rounded-[6px] bg-[var(--sos)] px-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
          >
            Send SOS
          </Link>
        </div>

        <nav className="flex-1 px-2 py-2" aria-label="Primary navigation">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-[6px] border-l-2 py-2.5 pr-3 pl-3 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]",
                      active
                        ? "border-[var(--text)] bg-[var(--surface-raised)] text-[var(--text)]"
                        : "border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Sidebar Footer: Account Menu & Simulation Notice */}
        <div className="border-t border-[var(--border)] p-4">
          <div className="relative">
            {menuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="mb-2 space-y-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface-raised)] p-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleTheme}
                  className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                  <span>{isDark ? "Light theme" : "Dark theme"}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open account menu"
              className="flex w-full items-center justify-between gap-2.5 rounded-[6px] p-1.5 text-left transition-colors hover:bg-[var(--surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-raised)] border border-[var(--border)] text-[13px] font-semibold text-[var(--text)]">
                  {initials}
                </span>
                <span className="truncate text-[13px] font-medium text-[var(--text)]">
                  {user.fullName}
                </span>
              </span>
              <ChevronUp
                className={cn(
                  "h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform",
                  menuOpen ? "rotate-180" : ""
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          <p className="mt-3 text-[13px] leading-snug text-[var(--text-muted)]">
            Simulation mode. No real messages are sent.
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar: Title only on desktop, title + compact account trigger on mobile */}
        <header className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-4 md:px-8 md:py-5">
          <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href="/dashboard"
                aria-label="Beacon dashboard"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] text-[var(--text)] md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
              >
                <BeaconMark className="h-6 w-6" />
              </Link>
              <h1 className="truncate text-[24px] font-semibold leading-tight tracking-tight">
                {title}
              </h1>
            </div>

            <div className="relative md:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account and theme menu"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
              >
                {initials}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Mobile account menu"
                  className="absolute right-0 top-12 z-40 w-56 space-y-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-2"
                >
                  <div className="border-b border-[var(--border)] px-2.5 py-2">
                    <div className="truncate text-[15px] font-medium">
                      {user.fullName}
                    </div>
                    <div className="text-[13px] text-[var(--text-muted)]">
                      Simulation mode. No real messages are sent.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={toggleTheme}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[6px] px-2.5 text-left text-[15px] text-[var(--text)] hover:bg-[var(--surface-raised)] cursor-pointer"
                  >
                    {isDark ? (
                      <Sun className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    )}
                    <span>{isDark ? "Light theme" : "Dark theme"}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      void logout();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[6px] px-2.5 text-left text-[15px] text-[var(--text)] hover:bg-[var(--surface-raised)] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-7 md:pb-10">
          <div className="mx-auto w-full max-w-[1080px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 md:hidden"
      >
        <Link
          href="/dashboard"
          className={cn(
            "flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-[6px] px-2 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]",
            pathname === "/dashboard" ? "text-[var(--text)]" : "text-[var(--text-muted)]"
          )}
        >
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>

        <Link
          href="/sos"
          aria-label="Send SOS"
          className="flex h-12 w-12 -mt-4 items-center justify-center rounded-full bg-[var(--sos)] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          <BeaconMark className="h-6 w-6" />
        </Link>

        <Link
          href="/contacts"
          className={cn(
            "flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-[6px] px-2 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]",
            pathname === "/contacts" ? "text-[var(--text)]" : "text-[var(--text-muted)]"
          )}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Contacts</span>
        </Link>

        <Link
          href="/history"
          className={cn(
            "flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-[6px] px-2 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]",
            pathname.startsWith("/history") ? "text-[var(--text)]" : "text-[var(--text-muted)]"
          )}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>History</span>
        </Link>
      </nav>
    </div>
  );
}
