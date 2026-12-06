# BizFlow — Visual Design System Specification

**Aesthetic Direction:** Premium Editorial SaaS — calm, authoritative, high-contrast, and tactile.  
**Anti-Patterns Explicitly Forbidden:** Purple/indigo/neon-blue gradients, glassmorphism blur cards, floating chat bubbles, emoji-stuffed headings, generic 3D blobs, or pill-shaped (`rounded-3xl`) containers.

---

## 1. Color Palette & CSS Custom Properties (`src/app/globals.css`)

Replace the default blue theme (`#2563eb`) with the **Editorial Forest & Warm Stone** system:

| Token | Hex | Purpose |
| :--- | :--- | :--- |
| `--color-surface` | `#FAF8F5` | Warm off-white page canvas |
| `--color-surface-elevated` | `#FFFFFF` | Card, table, and input surface |
| `--color-surface-muted` | `#F3F1EC` | Table headers, secondary badges, subtle wells |
| `--color-border` | `#E6E4DD` | Standard `1px` structural border |
| `--color-border-strong` | `#CFCBC0` | Input borders and active dividers |
| `--color-ink-900` | `#141413` | Primary charcoal headings and body figures |
| `--color-ink-700` | `#3D3C38` | Secondary body copy and table cells |
| `--color-ink-500` | `#6E6C65` | Muted labels, timestamps, and hints |
| `--color-brand-50` | `#EEF5F0` | Subtle forest tint for active nav & badges |
| `--color-brand-100` | `#D8EADF` | Secondary brand badge background |
| `--color-brand-200` | `#B5D6C2` | Disabled brand state / focus halo |
| `--color-brand-500` | `#2D6A4F` | Chart fill and interactive hover accent |
| `--color-brand-600` | `#1B4332` | Primary forest-green buttons & active indicators |
| `--color-brand-700` | `#133124` | Primary button hover state |
| `--color-brand-900` | `#0B1F17` | High-contrast brand ink & dark callout cards |
| **Semantic Good** | `#166534` / `#DCFCE7` | Completed jobs, recorded payments, reconciled cash |
| **Semantic Warn** | `#92400E` / `#FEF3C7` | Pending balances, unsettled cash, medium alerts |
| **Semantic Bad** | `#991B1B` / `#FEE2E2` | Overdue jobs, voided payments, high alerts |

---

## 2. Typography Scale

- **Headings (`--font-display`):** `"Manrope"`, `"Geist"`, system-ui, sans-serif (`tracking-tight`, `font-semibold`).
- **Body & UI (`--font-sans`):** `"Inter"`, `"Segoe UI"`, `"Noto Sans Devanagari"`, system-ui, sans-serif.
- **Financial & Ticket Numerals:** Always apply `font-variant-numeric: tabular-nums` (`tabular-nums`) to rupee amounts (`₹1,500`), ticket numbers (`SF-1001`), dates, and counts so columns align vertically.

| Style | Size / Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| **Display Hero** | `2.75rem` (44px) / `1.12` | `700` | Public homepage hero headline |
| **Section H1** | `1.875rem` (30px) / `1.2` | `600` | Public section headers |
| **App Page Title** | `1.375rem` (22px) / `1.3` | `600` | `PageHeader` in dashboard pages |
| **Card Title** | `0.875rem` (14px) / `1.4` | `600` | `CardTitle` (`text-sm font-semibold`) |
| **KPI Stat Value** | `1.5rem` (24px) / `1.25` | `600` | `StatCard` primary metric (`tabular-nums`) |
| **Body Default** | `0.875rem` (14px) / `1.5` | `400` | Tables, forms, descriptions |
| **Micro / Overline** | `0.75rem` (12px) / `1.4` | `600` | Table `Th`, `StatCard` labels (`uppercase tracking-wider`) |

---

## 3. Spacing, Radius, Borders & Elevation
- **Radius:** Restrained, architectural corners — `rounded-lg` (`8px`) for cards and modals; `rounded-md` (`6px`) for buttons, inputs, and selects; `rounded-full` only for compact status badges.
- **Borders:** Crisp `1px solid #E6E4DD` (`border-slate-200/80`). No thick borders or glowing outlines.
- **Shadows:** Minimal — `shadow-[0_1px_2px_rgba(20,20,19,0.04)]` on elevated white cards against `#FAF8F5`.
- **Spacing Scale:** `4px` base (`gap-3` / `12px` for dense KPI grids, `gap-4` / `16px` for operational cards, `p-5` / `20px` card padding, `py-16` / `64px` public marketing sections).

---

## 4. Core Component Specifications
- **Buttons (`src/components/ui/button.tsx`):**
  - `primary`: `bg-[#1B4332] text-white hover:bg-[#133124]`
  - `secondary`: `bg-white text-[#141413] border border-[#CFCBC0] hover:bg-[#F3F1EC]`
  - `danger`: `bg-[#991B1B] text-white hover:bg-[#7F1D1D]`
  - `ghost`: `text-[#3D3C38] hover:bg-[#F3F1EC]`
  - Minimum touch target: `min-h-10` (`40px`).
- **Tables (`src/components/ui/card.tsx`):**
  - Header row: `bg-[#F3F1EC] text-[#6E6C65] text-xs font-semibold uppercase tracking-wider`.
  - Body rows: `border-t border-[#E6E4DD] hover:bg-[#FAF8F5]`, right-aligned money columns with `tabular-nums`.
- **Forms (`src/components/ui/form.tsx`):**
  - Explicit `<label htmlFor="...">` above every input (`text-sm font-medium text-[#141413]`).
  - Focus ring: `2px solid #1B4332` with `2px` offset.
  - Inline error message (`role="alert"`) directly below the field in `#991B1B`.
- **Icons:** Lucide React (`size={18}` in navigation, `size={16}` in buttons/tables, `strokeWidth={1.75}`).
