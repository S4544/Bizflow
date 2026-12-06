# BizFlow — Responsive Design & Accessibility Guidelines

---

## 1. Breakpoint Architecture (Tailwind CSS 4)

| Breakpoint | Width | Target Device & Layout Behavior |
| :--- | :--- | :--- |
| **Base (Mobile)** | `< 640px` (`360px–639px`) | Field technicians & owners on phones. Single-column stack, off-canvas drawer sidebar (`w-72`), full-width primary buttons, horizontally scrollable data tables with sticky primary column or stacked summary cards. |
| **`sm` (Large Phone / Phablet)** | `≥ 640px` | 2-column form grids (`sm:grid-cols-2`), inline filter bars, 2-column KPI stat cards. |
| **`lg` (Tablet Landscape / Laptop)** | `≥ 1024px` | Persistent left sidebar (`w-64` expanded, `w-16` icon-collapsed), 3-column dashboard layout (`lg:grid-cols-3`), 2-column work order detail workspace. |
| **`xl` (Desktop Counter / Monitor)** | `≥ 1280px` | 4-column KPI grid (`xl:grid-cols-4`), `max-w-7xl` content container with generous breathing room. |

---

## 2. Mobile-First Operational Rules (Field & Counter Use)
1. **Touch Targets:** Every interactive control (`Button`, `LinkButton`, `Input`, `Select`, sidebar links, pagination controls) enforces `min-h-10` (`40px`) or `min-h-11` (`44px`) on mobile.
2. **Numeric & Phone Keyboards:**
   - Rupee amount fields (`amount`, `agreedAmount`) use `inputMode="decimal"`.
   - Phone fields (`phone`, `altPhone`) use `inputMode="tel"`.
3. **Responsive Data Tables:**
   - Wrap all tables in `overflow-x-auto rounded-lg border border-[#E6E4DD]` with `min-w-[560px]` so columns never crush or overlap on `360px` screens.
   - Keep ticket number (`SF-1001`) and rupee amounts `whitespace-nowrap tabular-nums`.
4. **Print Layout (`@media print`):**
   - `.no-print` hides the sidebar, top header, and action buttons on `/work-orders/[id]/receipt` so receipts print cleanly on A4 or thermal-compatible browser print dialogs.

---

## 3. Accessibility (WCAG 2.1 AA) & Internationalization
1. **Contrast Ratios:**
   - Primary ink `#141413` on `#FAF8F5` / `#FFFFFF` exceeds `15:1` (AAA).
   - Forest green `#1B4332` with white text `#FFFFFF` exceeds `10.5:1` (AAA).
   - Muted ink `#6E6C65` on `#FFFFFF` exceeds `5.1:1` (AA).
2. **Keyboard & Screen Reader Navigation:**
   - Global `:focus-visible` ring (`2px solid #1B4332`, `outline-offset: 2px`).
   - Mobile navigation drawer uses `role="dialog" aria-modal="true"`.
   - Every form control is paired with an explicit `<label htmlFor="...">` or `aria-label`.
   - Validation errors use `role="alert"` and status banners use `role="status"`.
3. **Multilingual Script Support (`en`, `hi`, `mr`):**
   - Font stack includes `"Noto Sans Devanagari"` and `"Nirmala UI"` so Hindi and Marathi glyphs render without clipped matras (`line-height: 1.5` minimum on body and form controls).
