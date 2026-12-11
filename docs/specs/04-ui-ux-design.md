# 04. UI and UX Design

## 1. Design direction

**Calm, restrained charcoal dark theme with daylight light theme and rare red SOS accents.** Built like a real safety utility rather than a generic card dashboard. Dark is default; a light theme toggle sits in the account menu.

Core design rules:
- **Red is strictly scoped.** Red appears only on the SOS trigger button, the 10-second countdown ring, the `Critical` priority marker, and destructive actions (`Delete contact`, `Mark as false alarm`). Navigation links, borders, brand marks, and general icons never use red.
- **Structure through space and hairlines.** Use `1px` hairline dividers and spacing for layout hierarchy. Box only the SOS readiness panel, Open alerts list, History table, Contacts list, and dialogs.
- **Plain human language.** No uppercase code labels (`SENT`, `CANCELLED`, `P1`), no ALL CAPS headings, no middle-dot concatenations (`Medical · P1`), no `"Welcome back"` greetings, and no filler subtitles. Action buttons and confirmation toasts use identical wording.
- **Simulation notice:** The plain sentence `"Simulation mode. No real messages are sent."` appears cleanly in the sidebar footer, mobile account menu, login/register arc panel, and SOS countdown screen (no pill badges).

## 2. Design tokens

CSS variables in `frontend/src/app/globals.css` drive both dark (`.dark`, default) and light (`:root`) themes, verified for `>= 4.5:1` WCAG AA text contrast:

| Token | Dark | Light | Purpose |
|---|---|---|---|
| `--bg` | `#16181D` | `#F4F5F7` | Page background |
| `--surface` | `#1D2026` | `#FFFFFF` | Sidebar, boxed panels, table surface, dialogs |
| `--surface-raised` | `#252932` | `#ECEEF2` | Inputs, hover states, stacked bar track, avatars |
| `--border` | `#2C313A` | `#DDE0E6` | `1px` hairline borders and dividers |
| `--text` | `#E8E9EC` | `#16181D` | Primary text |
| `--text-muted` | `#9A9FA9` | `#5B616C` | Helper copy, timestamps, secondary text |
| `--sos` / `--sos-text` | `#D4304A` / `#F2707F` | `#C42640` / `#C42640` | SOS button fill, destructive actions, `Critical` marker, form errors |
| `--amber` / `--amber-text` | `#E3A83B` / `#E3A83B` | `#B7791F` / `#8F5A10` | Waiting / `Sent` status dot, `High` priority marker |
| `--green` / `--green-text` | `#4CB38B` / `#4CB38B` | `#1F8A64` / `#187554` | Ready dot, `Resolved` status, success checkmarks |
| `--blue` / `--blue-text` | `#6C9BF2` / `#6C9BF2` | `#2B6CB0` / `#2B6CB0` | Info focus ring, 30-day chart bars, `Medium` marker |

- **Font:** `Atkinson Hyperlegible Next` via `next/font/google` (single font family across the app), with `font-variant-numeric: tabular-nums` on counts, counters, and times.
- **Type scale (sentence case):** `13px` meta/captions, `15px` body, `17px` section titles, `24px` page titles, `44px` solely for the SOS countdown digit.
- **Radius & borders:** `6px` for buttons, inputs, chips, and badges; `10px` for boxed panels, tables, and dialogs; `9999px` only for avatars and the round SOS trigger/countdown ring. `1px` hairline borders; zero gradients, zero glow, zero colored shadows.
- **Brand mark:** Custom inline SVG concentric signal arcs (`BeaconMark`) used in navigation, `icon.svg` favicon, SOS readiness button arcs, countdown ring, and split-screen auth backdrop (`BeaconArcField`).
- **Priority markers:** `1 Critical` (red dot/bar), `2 High` (amber), `3 Medium` (blue), `4 Low` (muted gray).
- **Status indicators:** `Sent` (amber dot), `Resolved` (green dot), `False alarm` (muted dot).

## 3. Layout

- **Desktop:** `232px` left sidebar (`BeaconMark` + `Beacon`, compact red `"Send SOS"` button, neutral `Dashboard` / `Contacts` / `History` nav links with a left active indicator, and footer with user initials avatar, name, account menu for theme toggle & `Log out`, plus `"Simulation mode. No real messages are sent."`). Top bar displays only the `24px` page title. Content max width `1080px`.
- **Phone (`360px`–`390px`):** Top bar with compact mark, title, and user initials menu button; fixed bottom tab bar with `Dashboard`, centered round red SOS button, `Contacts`, and `History` (`>= 44px` tap targets).

## 4. Screens

### Login and Register (`/login`, `/register`)
Two-column desktop layout (`lg:grid-cols-2`): form on the left (`"Sign in to Beacon"` / `"Create your Beacon account"`, show/hide password toggle, inline errors linked via `aria-describedby`, `devIndicators: false`), and a quiet large crop of concentric beacon arcs on the right with `"Simulation mode. No real messages are sent."` (no marketing tagline).

### Dashboard (`/dashboard`)
Two columns on desktop (`1fr` + `296px`):
- **Left column:**
  - **SOS Readiness panel:** `112px` round concentric-arc `"Send SOS"` button alongside plain status (`"Ready. N contacts will be alerted."` or `"Add a contact to enable SOS"`) and `"Starts a 10-second countdown. You can cancel."`.
  - **Summary sentence:** Single unboxed line below the panel (e.g. `"36 alerts in total, 24 this month. The last one was Medical, 2 hours ago."`). No stat cards.
  - **Open alerts:** Boxed triage list with count (`Open alerts (N)`), subtitle `"Alerts that are still open, most urgent first."`, thin left priority bar, category name, priority marker, one-line message, `"waiting Xh Ym"`, and `View` + `Mark as resolved` buttons. Empty state: `"No open alerts."`
- **Right column:** Unboxed hairline Contacts list with initial avatars, name, relation, formatted phone, `"x of 10"`, and `"Manage contacts"` link.
- **Activity section (bottom, unboxed):** Wide 30-day bar chart (`Recharts` with axis + tooltip), category proportion bars, and a single horizontal stacked status split bar (`Sent`, `Resolved`, `False alarm`) with legend. No donut charts.

### Contacts (`/contacts`)
Single toolbar with search input, `"x of 10 saved"` counter, and `"Add contact"` button. Hairline-bordered contact rows with initials avatar, name, relation, `+91` formatted phone, edit and delete icon buttons, add/edit `ContactFormDialog`, and destructive `ConfirmDialog` (`"Delete contact"`).

### Send SOS (`/sos`)
1. **Choose category:** 7 hairline-divided rows (Medical and Fire first) showing name, one-line symptom hint, and priority word.
2. **Message:** Category header with priority marker, template chips (`lib/templates.ts`), `5–300` character textarea with live counter, optional location input.
3. **Review:** Plain summary showing category, priority, message, location, and contacts who will be alerted, plus red `"Send SOS"` button.
4. **Duplicate warning dialog (if server returns `409`):** `"Similar alert sent recently"` with `"Send anyway"` and `"Go back"`.
5. **Countdown screen:** Calm full-screen `#16181D` overlay with concentric-arc `10` to `0` SVG ring, `aria-live="polite"` status, and large `"Cancel"` button (`Escape` also cancels without sending).
6. **Success screen:** `"SOS sent (simulated)"`, time, category and priority, notified contact checkmarks, `"View alert"` and `"Back to dashboard"` buttons.

### History (`/history`) & Alert details (`/history/[id]`)
- **History:** Single toolbar row (search, category filter, status filter using `Sent`/`Resolved`/`False alarm`, sort dropdown, `"Export CSV"` button), dense `44px` hairline desktop table (time with exact timestamp tooltip, category, priority marker, status dot + word, message, `View`), hairline list on phones, pagination.
- **Alert details:** Top bar with category, priority marker, status indicator, and right-aligned `"Mark as resolved"` / `"Mark as false alarm"` buttons (only when `Sent`). Two columns below: message, location, and notified contacts on the left; audit-backed activity timeline on the right.

## 5. Alert templates (`lib/templates.ts`), Motion, States & Accessibility

- **Templates:** 3 short templates under 150 characters per category.
- **Motion:** Zero card entrance animations and zero idle pulse. Transitions apply only to user actions (menu/dialog open, countdown arc progress, success state), disabled automatically under `prefers-reduced-motion`.
- **States:** Every screen implements layout-matched loading skeletons, helpful one-sentence empty states, `"Try again"` error views, and button-matched `sonner` toasts.
- **Accessibility:** `>= 4.5:1` contrast in dark & light themes, visible `--blue` focus rings, `>= 44px` mobile touch targets, `useFocusTrap` + `Escape` close on all dialogs and countdown overlay, `aria-live="polite"` countdown announcements, and `aria-describedby` field error links.
