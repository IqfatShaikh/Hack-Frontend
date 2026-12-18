# AQUANEX — Smart Water Management Design System

Extracted directly from the Google Stitch project **AquaNEX Smart Water Platform** (`projects/2307701717410411701`, design system asset `assets/canvas_node_node_2805177185363475248`) and its 9 reference screens.

---

## 1. Overview & Visual Direction

AQUANEX balances **civic authority** with **clean environmental technology**: structured, high-legibility operational surfaces anchored by deep Primary Navy (`#0B2545`), calm sky-tinted canvas layers (`#F4F8FC` and `#DCEAF7`), and crisp white elevated cards (`#FFFFFF`) framed by subtle slate-blue hairline borders (`#B7C8E1`). All four user portals (Citizen, Ground Team, Locality Head, and Admin) share this single unified design language.

---

## 2. Color System

### Brand & Surface Tokens

| Token | Hex | Usage |
|---|---|---|
| `primary` / `primary-navy` | `#0B2545` | Sidebars, primary CTAs, primary headings, dark brand anchor |
| `on-primary` | `#FFFFFF` | Text & icons on Primary Navy surfaces |
| `primary-container` | `#D5E3FF` | Tinted primary badges, subtle highlight containers |
| `secondary` / `secondary-blue` | `#134074` | Active sidebar navigation pill, hover state on primary actions, links |
| `on-secondary` | `#FFFFFF` | Text & icons on Secondary Blue |
| `secondary-container` | `#EBF1FF` | Secondary tint fills, informational status pills |
| `accent` / `accent-aqua` | `#5B9BD5` | Active telemetry accents, focus rings, chart secondary series, logo badge |
| `on-accent` | `#0B1C30` | Foreground on Accent Aqua |
| `accent-container` | `#CFE5FF` | Accent pill containers |
| `surface` | `#F4F8FC` | Primary dashboard viewport background |
| `surface-low` | `#EAF1FF` | Table header rows, subtle nested callouts, secondary hover |
| `surface-lowest` | `#FFFFFF` | Elevated cards, sticky top header, modals, inputs, tables |
| `surface-variant` / `light-background` | `#DCEAF7` | Hero section background, soft band dividers |
| `on-surface` | `#0B1C30` | Primary body & heading dark text |
| `on-surface-variant` | `#38485D` | Secondary/muted text, table metadata, helper captions |
| `outline` | `#68788F` | Strong subtle icons/strokes |
| `outline-variant` | `#B7C8E1` | Hairline card/input/table/header borders |

### Semantic Status Tokens (Operational States Only)

| State | Color | Container | Foreground | Usage |
|---|---|---|---|---|
| **Success** | `#16A34A` | `#DCFCE7` | `#14532D` | Normal, Safe, Online, Available, Resolved, Delivered, Completed |
| **Warning** | `#F59E0B` | `#FEF3C7` | `#78350F` | Warning, Pending, In Progress, Awaiting Verification, Maintenance |
| **Critical** | `#DC2626` | `#FEE2E2` | `#7F1D1D` | Critical Alert, Urgent Priority, Offline Node, Rejected |
| **Info** | `#134074` | `#EBF1FF` | `#134074` | Submitted, Under Review, Assigned, Approved, Dispatched |

---

## 3. Typography

- **Display & Headings**: `Poppins` (fallback UI geometric sans stack; `700` Display, `600` Section/Card Headlines).
  - `display-lg`: `44px` / `50px` (`-0.75px` tracking)
  - `display-lg-mobile`: `30px` / `36px` (`-0.5px` tracking)
  - `headline-lg`: `28px` / `34px` (`-0.3px` tracking)
  - `headline-md`: `22px` / `28px` (`-0.2px` tracking)
  - `headline-sm`: `18px` / `24px`
- **Body, Forms, Tables & UI Controls**: `Inter` (`400` Body, `600` Labels).
  - `title-md`: `16px` / `22px`, `body-lg`: `16px` / `24px`, `body-md`: `14px` / `20px`, `body-sm`: `12px` / `16px`
  - `label-lg`: `14px` / `20px`, `label-md`: `12px` / `16px`, `label-sm`: `11px` / `14px`
- **Reference IDs, Timestamps & Sensor Metrics**: `Red Hat Mono` with `tabular-nums` (`13px` / `18px`, `500` weight).
- **Icons**: `Lucide React` (`w-4 h-4` inline controls, `w-5 h-5` section/card headers).

---

## 4. Layout, Spacing, Shapes & Elevation

- **Layout Grid**: `12-column` responsive grid (`max-width: 1280px` centered marketing/landing containers, fluid full-width shell with `256px` persistent `#0B2545` sidebar on desktop `lg:` and slide-over drawer + bottom bar on tablet/mobile).
- **Spacing Scale (`4px / 8px`)**: `4px` (`xs`), `8px` (`sm`), `16px` (`md`), `24px` (`lg` card padding & page margins), `32px` (`xl`), `48px` (`section`).
- **Border Radius**:
  - `4px` (`sm`): Tight indicator tags
  - `8px` (`DEFAULT`): Buttons, inputs, sidebar nav items, table action controls
  - `12px` (`md`): Elevated cards, tables, alert panels
  - `16px` (`lg`): Modals, floating Voice Assistant panel
  - `9999px` (`full`): Status & count pills
- **Elevation**: Soft navy-tinted shadows (`0 4px 16px -2px rgba(11, 37, 69, 0.06)`) paired with `#B7C8E1` hairline borders. Avoid neon glow, heavy shadows, or heavy glassmorphism.
- **Motion**: Crisp `120ms ease-out` state transitions; `220ms cubic-bezier(0.2, 0, 0, 1)` modal/drawer entrances; honors `prefers-reduced-motion`.

---

## 5. Responsive Breakpoints

- **Large Desktop (`1440px`)**: Persistent `256px` `#0B2545` sidebar, multi-column KPI/chart grids, full data tables.
- **Laptop (`1024px`)**: Collapsible `256px` / `80px` sidebar, balanced 2–4 column grids.
- **Tablet (`768px`)**: Slide-over `#0B2545` drawer menu, 2-column KPIs, responsive chart/map stacking, scrollable tables.
- **Mobile (`375px`)**: Drawer menu + bottom quick bar, single-column stacked cards, full-width touch buttons (`min-h-[42px]`), edge-safe floating voice panel (`w-[94vw]`).

---

## 6. Reference Screen Mapping

| Stitch Screen | AQUANEX Route Targets |
|---|---|
| `1. Home & Landing` | `/` |
| `2. Citizen Dashboard` | `/citizen` |
| `3. Pipeline Leakage & Issue Reporting` | `/citizen/report-issue`, `/ground-team/inspection` |
| `4. Complaint Tracking` | `/citizen/my-complaints`, `/citizen/my-complaints/[id]`, `/citizen/public-complaints`, `/ground-team/my-tasks` |
| `5. Water Quality Monitoring` | `/citizen/water-quality`, `/admin/water-quality`, `/locality-head/sensors` |
| `6. Flood & Water-Level Alerts` | `/citizen/water-level`, `/admin/water-level` |
| `7. Community Reports` | `/citizen/nearby-reports`, `/ground-team/incidents`, `/locality-head/monitoring` |
| `8. Municipal Admin Dashboard` | `/admin`, `/admin/*`, `/locality-head`, `/ground-team` |
| `9. Area Admin & Tanker Booking` | `/citizen/tanker-booking`, `/locality-head/tankers`, `/admin/tankers`, `/locality-head/*` |
