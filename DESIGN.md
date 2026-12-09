---
name: FinCurate 2.0
description: Matte dark graphite precision financial workbench for Indian mutual fund analytics.
colors:
  canvas: "#0c0d0f"
  surface: "#121417"
  recessed: "#0f1114"
  elevated: "#191c21"
  border-hairline: "#23262d"
  border-strong: "#323640"
  ivory-ink: "#f2f1ec"
  ash-secondary: "#a2a6b0"
  graphite-muted: "#8a8f9b"
  verdigris-accent: "#2ea89c"
  sage-positive: "#34b89a"
  oxblood-negative: "#d96b78"
  periwinkle-secondary: "#7e8ce0"
  amber-series: "#e0b05c"
typography:
  display:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.verdigris-accent}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ivory-ink}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  panel-surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ivory-ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
---

# Design System: FinCurate 2.0

## Overview

**Creative North Star: "Matte Dark Graphite Financial Instrument"**

FinCurate 2.0 treats Indian mutual fund screening and rolling XIRR analysis like a calm, tactile financial ledger rather than a promotional SaaS site. Matte charcoal planes, 1px hairline rules, warm ivory prose, and tabular monospace figures let investors scan dense multi-column ratios and multi-year return curves without visual fatigue or decorative glare.

**Key Characteristics:**
- Matte graphite canvas with zero ambient radial glows or frosted-glass blur decoration.
- Structural hierarchy conveyed through subtle tonal stepping and 1px hairline dividers.
- Clear typographic separation between readable scheme names (`Public Sans`) and aligned measurement numerals (`JetBrains Mono`).
- Restrained semantic color reserved strictly for active controls, benchmark signals, and positive/negative directional returns.

## Colors

The palette pairs neutral matte charcoal grounds with warm ivory ink and muted sage-emerald / oxblood-rose financial semantics.

### Primary
- **Verdigris Accent** (`#2ea89c`): Used for active navigation icons, focused input/select borders, active preset/horizon pills, and primary action buttons.

### Secondary
- **Sage Positive** (`#34b89a`): Positive annualized returns, excess Alpha, Direct Plan highlights, and SIP XIRR chart lines.
- **Oxblood Negative** (`#d96b78`): Negative returns, Max Drawdown figures, destructive confirmation actions, and error alerts.
- **Periwinkle Secondary** (`#7e8ce0`): Rolling Lumpsum CAGR chart series and multi-fund comparison series 2.

### Neutral
- **Canvas Obsidian** (`#0c0d0f`): Primary page backdrop.
- **Ledger Surface** (`#121417`): Primary data tables, mobile fund cards, KPI ledger strips, and chart containers.
- **Recessed Rail** (`#0f1114`): Sidebar rail, filter ribbon, table super-headers, pagination footer, and metric sub-cells.
- **Elevated Plane** (`#191c21`): Hovered table rows, active segmented buttons, and custom chart tooltips.
- **Hairline Border** (`#23262d`): Standard 1px structural divider across panels, table cells, and inputs.
- **Strong Border** (`#323640`): Active pill borders, tooltip frames, and high-emphasis dividers.
- **Warm Ivory Ink** (`#f2f1ec`): Primary headings, scheme titles, and numeric cell values.
- **Cool Slate Ash** (`#a2a6b0`): Subtitles, table column labels, and inactive control text.
- **Muted Graphite** (`#8a8f9b`): Super-headers, unit labels, axis ticks, and timestamps (verified above WCAG AA 4.5:1 on `#121417`).

**The Accent Restraint Rule.** Verdigris and Sage appear only on active state, focus rings, Direct Plan tags, and positive financial figures -- never as ambient background glows.

## Typography

**Body & UI Font:** `Public Sans` (with `ui-sans-serif, system-ui, sans-serif` fallback)
**Measurement / Mono Font:** `JetBrains Mono` (with `ui-monospace, SFMono-Regular, monospace` fallback)

**Character:** `Public Sans` handles scheme titles, mastheads, and descriptive copy with calm editorial legibility, while `JetBrains Mono` (`font-num` with `tnum` and `zero`) locks every return percentage, NAV, scheme code, and chart axis tick onto a consistent grid.

### Hierarchy
- **Display / Masthead** (600, `1.5rem` to `1.875rem`, line-height `1.2`, tracking `-0.02em`): Page titles on `/`, `/compare`, `/fund/[id]`, and `/credits`.
- **Section Title** (600, `1rem` to `1.125rem`, line-height `1.35`): Chart panel and metric section headers.
- **Body** (400-500, `0.875rem`, line-height `1.5`): Descriptions, scheme names, and summary bullets.
- **Numeric Ledger** (500-600, `0.8125rem` to `1.875rem`, `font-num`): Table cells, KPI strips, tooltips, and chart axis ticks.
- **Super-Header / Label** (600, `0.625rem` to `0.6875rem`, uppercase, tracking `0.09em`): Grouped table column categories and uppercase section dividers.

## Layout

- **Responsive Shell:** Below `768px` (`md`), navigation moves into a slide-over drawer with a sticky mobile top bar and direct `Compare` quick link; from `768px` upward, a persistent collapsible rail (`256px` expanded / `80px` collapsed) anchors the workspace.
- **Content Measure:** Screener and comparison workbenches cap at `1520px` and `1440px` respectively; fund detail pages cap at `1152px` (`max-w-6xl`).
- **Mobile vs Desktop Data:** Screener (`/`) and Comparison (`/compare`) switch from stacked hairline ledger cards (`< 768px`) to sticky-identity multi-column tables (`>= 768px`) with grouped column super-headers.

## Elevation & Depth

Surfaces are flat by default and convey hierarchy strictly through tonal stepping (`#0c0d0f` canvas -> `#0f1114` recessed -> `#121417` surface -> `#191c21` elevated hover/tooltip) and 1px `#23262d` hairline borders rather than drop shadows or backdrop blur.

**The Flat-By-Default Rule.** Only floating overlays (autocomplete dropdowns, custom chart tooltips, mobile drawer) carry light shadow separation alongside `#323640` borders.

## Shapes

- **Panels & Ledgers:** `12px` radius (`rounded-xl`) with 1px `#23262d` hairline borders; joined multi-metric KPI strips use `divide-x`/`divide-y` inside a single `12px` frame.
- **Controls, Inputs & Pills:** `8px` radius (`rounded-lg`) for inputs, buttons, and segmented controls; `6px` (`rounded-md`) for preset pills, removable filter chips, and `Direct`/`Regular` scheme badges.

## Components

### Buttons & Segmented Controls
- **Height & Touch:** Minimum `44px` height on mobile and `pointer: coarse` devices (`34px-38px` on fine desktop pointers).
- **Selected State:** `#191c21` fill with `#2ea89c` or `#323640` 1px border and `#f2f1ec` text.

### Inputs & Selects
- **Style:** `#121417` or `#0f1114` fill, 1px `#23262d` border, `8px` radius, `16px` (`text-base`) font size on mobile (`12px-14px` on `sm+`) to prevent iOS Safari focus zoom.
- **Focus:** `2px` `#2ea89c` outline (`outline-offset: 2px`) or `#2ea89c` border shift.

### Custom Chart Tooltip (`ChartTooltip`)
- **Style:** `#191c21` matte card with `#323640` 1px border, `8px` radius, `font-num` date header separated by a `#23262d` hairline, and aligned color-dot metric rows.

### Navigation (`Sidebar`)
- **Style:** `#0f1114` full-height rail with `#23262d` right hairline, active `#191c21` pill, `#2ea89c` active icon, and 2-step shortlist clear confirmation.

## Do's and Don'ts

### Do:
- **Do** use `font-num` (`JetBrains Mono` + `tabular-nums`) for every financial figure, percentage, NAV, ratio, and scheme code.
- **Do** pair `Direct`/`Regular` and `Growth`/`IDCW` micro-badges with fund names so truncation never hides plan identity.
- **Do** display Nifty 50 benchmark, 6% risk-free rate, and informational/non-advisory disclaimers on analytical views.

### Don't:
- **Don't** add ambient radial gradients, `backdrop-blur` glass cards, or one-sided accent border bars.
- **Don't** hard-code hex colors in components; reference `globals.css` tokens or `src/lib/chartTheme.ts`.
- **Don't** drop below `44x44px` touch targets on `< 768px` viewports or `pointer: coarse` devices.
