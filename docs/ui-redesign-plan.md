# Beacon — UI Redesign Plan

## 1. Design Principles

1. **Calm, serious, human safety instrument:** Avoid decorative gradients, colored glows, pill-badge clutter, and identical boxed dashboard widgets. Structure pages with whitespace and crisp `1px` hairline dividers; reserve bordered boxes only for the **SOS readiness panel**, **Open alerts triage list**, **History table**, and **dialogs**.
2. **Strict color discipline (red is rare):** Red appears **only** on the SOS button, the 10-second countdown ring, the `Critical` priority marker, and explicitly destructive actions (`Delete contact`, `Mark as false alarm`). Navigation items, logos, borders, and generic icons never use red.
3. **Human safety language over developer jargon:** Never render internal enum codes (`SENT`, `CANCELLED`, `P1`, `MEDICAL`), HTTP status codes, middle-dot concatenations (`Medical · P1`), ALL CAPS eyebrows, or `"Welcome back"` filler. Action buttons and confirmation toasts share exact wording.
4. **Legibility & WCAG AA first:** Use a single type family (`Atkinson Hyperlegible Next`) with `tabular-nums` for counts and times, sentence case everywhere, >= 4.5:1 text contrast on both themes, >= 44px touch targets on mobile, and visible keyboard focus rings.
5. **Concentric Beacon arc motif:** Replace the generic shield icon with a custom inline SVG signal mark of three concentric arcs, echoed in the SOS readiness button ring, the countdown ring, the SVG favicon, and a quiet architectural background crop on authentication screens.
6. **Zero gratuitous motion:** No entrance animations on cards and no idle pulsing glow. Motion answers direct user actions only (dialog open, countdown progress, success checkmarks) and honors `prefers-reduced-motion`.

---

## 2. Color Tokens (Dark Default + Light Mode)

Contrast ratios are checked against their surfaces (`#16181D`, `#1D2026`, `#252932` in Dark; `#F4F5F7`, `#FFFFFF`, `#ECEEF2` in Light). Where starter light-mode amber (`#B7791F` = 3.64:1) or light-mode green (`#1F8A64` = 4.30:1) fell below 4.5:1 for small text on `#FFFFFF`, we keep the crisp starter hue for graphical markers/bars (`>= 3:1` UI component contrast) and provide >= 4.5:1 `--*-text` tokens for text labels.

| Token | Dark Value | Light Value | Role & Contrast Note |
|---|---|---|---|
| `--bg` | `#16181D` | `#F4F5F7` | App canvas |
| `--surface` | `#1D2026` | `#FFFFFF` | Sidebar, boxed panels, table header/rows, dialogs |
| `--surface-raised` | `#252932` | `#ECEEF2` | Inputs, hover states, stacked bar background, avatars |
| `--border` | `#2C313A` | `#DDE0E6` | `1px` hairline borders & section dividers |
| `--text` | `#E8E9EC` | `#16181D` | Primary text (> 11:1) |
| `--text-muted` | `#9A9FA9` | `#5B616C` | Meta labels, timestamps, subtitles (~5.4:1–5.9:1) |
| `--sos` | `#D4304A` | `#C42640` | SOS fill, destructive buttons, critical marker (white text > 4.8:1) |
| `--sos-text` | `#F2707F` | `#C42640` | Red text labels & inline field errors (~5.6:1 dark, 5.8:1 light) |
| `--amber` | `#E3A83B` | `#B7791F` | Open/waiting markers, High priority marker |
| `--amber-text` | `#E3A83B` | `#8F5A10` | Amber text labels (adjusted light text contrast ~5.3:1) |
| `--green` | `#4CB38B` | `#1F8A64` | Ready/resolved dot, success markers |
| `--green-text` | `#4CB38B` | `#187554` | Green text labels (adjusted light text contrast ~5.4:1) |
| `--blue` | `#6C9BF2` | `#2B6CB0` | Rare info accent & Medium priority marker (~5.3:1+) |

---

## 3. Typography, Scale & Radii

- **Font family:** `Atkinson Hyperlegible Next` via `next/font/google` (single family throughout).
- **Numeric style:** `font-variant-numeric: tabular-nums` on countdowns, chart counts, character counters, relative/exact times, and `"x of 10"` counters.
- **Type scale (sentence case everywhere):**
  - `13px` — Meta labels, table captions, helper text, sidebar footer note
  - `15px` — Body text, form inputs, table rows, descriptions
  - `17px` — Section titles (`Open alerts`, `Activity`, `Contacts`, dialog titles)
  - `24px` — Page titles (`Dashboard`, `Contacts`, `History`, `Send SOS`)
  - `36px`–`44px` — **Reserved solely** for the SOS readiness callout / 10-second countdown digits
- **Radii & Hairlines:**
  - `6px`: buttons, inputs, status/priority pills, template chips
  - `10px`: boxed panels (`SOS readiness panel`, `Open alerts list`, `History table`, `Dialogs`)
  - `9999px`: user & contact initial avatars, round SOS trigger button (`112px`) & countdown ring
  - `1px`: all borders and section dividers; zero gradients, zero glow, zero colored shadows.

---

## 4. Semantic Labels & Action Mapping

- **Priority (`getPriorityMeta`):** `1` -> `Critical` (red marker), `2` -> `High` (amber marker), `3` -> `Medium` (blue marker), `4` -> `Low` (muted marker).
- **Status (`getStatusLabel`):** `SENT` -> `Sent`, `RESOLVED` -> `Resolved`, `CANCELLED` -> `False alarm`, `CREATED` -> `Created`.
- **Action-to-Toast Parity:**
  - `Send SOS` -> `"SOS sent (simulated)."`
  - `Add contact` -> `"Contact added."`
  - `Save changes` -> `"Contact saved."`
  - `Delete contact` -> `"Contact deleted."`
  - `Mark as resolved` -> `"Marked as resolved."`
  - `Mark as false alarm` -> `"Marked as false alarm."`
  - `Export CSV` -> `"CSV exported."`

---

## 5. Wireframes

### Dashboard — Desktop (`1440px`)

```text
+--------------------+--------------------------------------------------------------------+
| [arcs] Beacon      | Dashboard                                                          |
| [Send SOS] (red)   +-----------------------------------------+--------------------------+
|                    | +-------------------------------------+ | Contacts          4 of 10 |
| | Dashboard        | |   ((()))    Ready. 6 contacts will  | |--------------------------|
|   Contacts         | |  Send SOS   be alerted.             | | (PN) Priya Nair          |
|   History          | |  (112px)    Starts a 10s countdown. | |      Parent  +91 987...  |
|                    | +-------------------------------------+ | (RS) Rohan Sharma        |
|                    | 36 alerts in total, 24 this month.      | |      Sibling +91 981...  |
|                    | The last one was Medical, 2 hours ago.  | | ...                      |
|                    |                                         | Manage contacts ->       |
|                    | Open alerts (3)                         |                          |
|                    | Alerts that are still open, most urgent |                          |
| (AS) Aarav Sharma  | +-------------------------------------+ |                          |
|  Theme / Log out   | | | Medical   Message... waiting 2h10m| |                          |
| Simulation mode.   | | |           [View] [Mark as resolved]| |                          |
| No real messages   | |-------------------------------------| |                          |
| are sent.          | | | Accident  Message... waiting 1d 2h| |                          |
+--------------------+-----------------------------------------+--------------------------+
                     | Activity                                                           |
                     | Last 30 days (bar chart)          | Categories (proportion bars)   |
                     | Status split: [===========|==|==]  Sent · Resolved · False alarm   |
                     +--------------------------------------------------------------------+
```

### Dashboard — Phone (`390px`)

```text
+--------------------------------------+
| [arcs] Dashboard     (AS) menu       |
+--------------------------------------+
| +----------------------------------+ |
| |    ((()))    Ready. 6 contacts   | |
| |   Send SOS   will be alerted.    | |
| |              Starts a 10s...     | |
| +----------------------------------+ |
| 36 alerts in total, 24 this month.   |
|                                      |
| Open alerts (3)                      |
| +----------------------------------+ |
| | Medical                          | |
| | "Severe chest pain..." waiting 2h| |
| | [View]        [Mark as resolved] | |
| +----------------------------------+ |
|                                      |
| Activity                             |
| Last 30 days (bar chart)             |
| Categories (proportion bars)         |
| Status split [=========|===|==]      |
|                                      |
| Contacts (6 of 10)   Manage ->       |
| (PN) Priya Nair · Parent             |
+--------------------------------------+
| Dashboard |   (SOS)   | Contacts | H |
+--------------------------------------+
```

### Send SOS Flow (Single Guided View)

```text
Step 1 (Category)           Step 2 (Message)             Step 3 (Review)
+---------------------+     +----------------------+     +----------------------+
| 1. Category         |     | < Back               |     | < Back               |
|---------------------|     | Medical · Critical   |     | Ready to send SOS    |
| Medical      Crit.  | --> | [Chip] [Chip] [Chip] | --> | Category: Medical    |
| Fire         Crit.  |     | [Textarea (5..300) ] |     | Message: "..."       |
| Accident     High   |     | Location (optional)  |     | Location: ...        |
| Harassment   High   |     | [Review SOS ->]      |     | Will notify 6: ...   |
| Nat. Disast. High   |     +----------------------+     | [Send SOS] (red)     |
| Theft        Med.   |                                  +----------------------+
| Other        Low    |                                            |
+---------------------+                                            v
                                                          Full-screen Countdown
                                                          +----------------------+
                                                          |   Concentric Arcs    |
                                                          |          10          |
                                                          | Sending SOS in 10... |
                                                          |       [Cancel]       |
                                                          +----------------------+
                                                                   | (0s)
                                                                   v
                                                          Success Screen
                                                          +----------------------+
                                                          | SOS sent (simulated) |
                                                          | [v] Priya Nair       |
                                                          | [v] Rohan Sharma     |
                                                          | [View alert] [Dash]  |
                                                          +----------------------+
```

---

## 6. Self-Review & Plan Refinements (Pre-Implementation Critique)

Before writing code, I audited the initial plan for generic dashboard defaults and changed five things:

1. **Removed remaining nested-box clutter on the Dashboard:**
   - *Default impulse:* Wrapping the Activity charts and the right-hand Contacts panel inside `10px` bordered cards just like the SOS panel and Open alerts list.
   - *Change & Why:* Only the **SOS readiness panel** and the **Open alerts triage list** (plus History table and dialogs) are boxed on the Dashboard. The Activity analytics area and right-hand Contacts rail sit directly on the page canvas separated by clean `1px` `--border` hairline rules and vertical rhythm, eliminating the "grid of equal rounded boxes" feel.
2. **Replaced hero stat cards with one plain summary sentence:**
   - *Default impulse:* Keeping a compact 3-column mini-stat strip (`Total`, `This month`, `Last alert`) inside the top area.
   - *Change & Why:* Replaced with a single human-readable `15px` sentence directly beneath the SOS readiness panel (e.g. `"36 alerts in total, 24 this month. The most recent was Medical, 2 hours ago."`), keeping focus strictly on readiness and open alerts.
3. **Eliminated icon-card grids in SOS Step 1:**
   - *Default impulse:* Rendering 7 uniform 2-column category cards with large tinted icon badges.
   - *Change & Why:* Built Step 1 as a calm, scannable vertical list separated by hairline borders (`Medical` and `Fire` at top), displaying category name + concise symptom hint on the left and priority marker dot + word (`Critical`, `High`, `Medium`, `Low`) on the right.
4. **Cleaned the Top Bar and Sidebar Footer:**
   - *Default impulse:* Keeping the theme toggle button, user name chip, and Logout button in the top header and a `"Simulation only"` pill badge at the bottom.
   - *Change & Why:* Desktop top bar renders **only** the `24px` page title. User avatar (`initials`), full name, popover/inline theme switch + `Log out`, and the plain sentence `"Simulation mode. No real messages are sent."` live in the `232px` sidebar footer (with a compact mobile account menu button in the mobile `<header>` so phone users retain access to theme switching and logging out without crowding desktop).
5. **Purged middle dots and uppercase code strings from every UI layer:**
   - *Default impulse:* Reusing `categoryLabel · P1` and `SENT` / `CANCELLED` directly from API strings in badges and timelines.
   - *Change & Why:* Added dedicated label formatters so every visible status reads `Sent`, `Resolved`, or `False alarm`, every priority reads `Critical`, `High`, `Medium`, or `Low`, middle-dot joins are replaced with proper spacing/columns, and every button matches its toast message verbatim.
