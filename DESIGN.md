---
name: FinCurate 2.0
description: Matte dark graphite precision financial workbench for Indian mutual fund analytics.
colors:
  canvas: "#08090b"
  surface: "#13161b"
  recessed: "#0c0e12"
  elevated: "#1b1f27"
  border-hairline: "#232730"
  border-strong: "#343a47"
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
- Tactile obsidian canvas (`#08090b`) layered with a masked `22px` dot-grid (`.bg-instrument-grid`), inline SVG micro-grain (`.bg-film-grain`), and a restrained top-center overhead light wash.
- Anodized panel depth (`.instrument-panel`) using subtle vertical tonal gradients, `1px` specular top-edge catch-lights (`inset 0 1px 0 rgba(255,255,255,0.05)`), and soft depth shadows without blurred frosted glass.
- Clear typographic separation between readable scheme names (`Public Sans`) and aligned measurement numerals (`JetBrains Mono`), paired with inline Up/Down capture gauge micro-bars in screener and comparison ledgers.
- Restrained semantic color reserved strictly for active controls, benchmark signals, live AMFI data indicator, and positive/negative directional returns.

## Colors

The palette pairs neutral matte charcoal grounds with warm ivory ink and muted sage-emerald / oxblood-rose financial semantics.

### Primary
- **Verdigris Accent** (`#2ea89c`): Used for active navigation icons, focused input/select borders, active preset/horizon pills, and primary action buttons.

### Secondary
- **Sage Positive** (`#34b89a`): Positive annualized returns, excess Alpha, Direct Plan highlights, and SIP XIRR chart lines.
- **Oxblood Negative** (`#d96b78`): Negative returns, Max Drawdown figures, destructive confirmation actions, and error alerts.
- **Periwinkle Secondary** (`#7e8ce0`): Rolling Lumpsum CAGR chart series and multi-fund comparison series 2.

### Neutral
- **Canvas Obsidian** (`#08090b`): Primary page backdrop beneath subtle dot-grid and film-grain texture layers.
- **Ledger Surface** (`#13161b`): Primary data tables, mobile fund cards, KPI ledger strips, and chart containers (`.instrument-panel`).
- **Recessed Rail** (`#0c0e12`): Sidebar rail, table super-headers, pagination footer, and metric sub-cells.
- **Elevated Plane** (`#1b1f27`): Hovered table rows, active segmented buttons (`.anodized-active`), and custom chart tooltips.
- **Hairline Border** (`#232730`): Standard 1px structural divider across panels, table cells, and inputs.
- **Strong Border** (`#343a47`): Active pill borders, tooltip frames, and high-emphasis dividers.
- **Warm Ivory Ink** (`#f2f1ec`): Primary headings, scheme titles, and numeric cell values.
- **Cool Slate Ash** (`#a2a6b0`): Subtitles, table column labels, and inactive control text.
- **Muted Graphite** (`#8a8f9b`): Super-headers, unit labels, axis ticks, and timestamps (verified above WCAG AA 4.5:1 on `#13161b`).

**The Accent Restraint Rule.** Verdigris and Sage appear only on active state, focus rings, the Screener headline accent/live indicator, Up Capture gauges, Direct Plan tags, and positive financial figures, plus one soft top-center overhead sheen.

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

Surfaces convey physical hardware hierarchy through four layers: `#08090b` textured canvas (`.bg-instrument-grid` + `.bg-film-grain` + top-center `radial-gradient`) -> `#0c0e12` recessed rails & wells -> `.instrument-panel` cards (`#13161b` -> `#101318` gradient with `1px` specular top-edge catch-light and `0 8px 20px -12px rgba(0,0,0,0.75)` depth shadow) -> `#1b1f27` anodized active controls & tooltips (`.anodized-active`). Floating overlays (autocomplete dropdowns, custom chart tooltips, mobile drawer) pair `#1b1f27` elevation with `#343a47` borders.

## Shapes

- **Panels & Ledgers:** `12px` radius (`rounded-xl`) with 1px `#232730` hairline borders (`.instrument-panel`); joined multi-metric KPI strips use `divide-x`/`divide-y` inside a single `12px` frame.
- **Controls, Inputs & Pills:** `8px` radius (`rounded-lg`) for inputs, buttons, and segmented controls; `6px` (`rounded-md`) for preset pills, removable filter chips, and `Direct`/`Regular` scheme badges.

## Components

### Buttons & Segmented Controls
- **Height & Touch:** Minimum `44px` height on mobile and `pointer: coarse` devices (`34px-38px` on fine desktop pointers).
- **Selected State:** `.anodized-active` (`#1b1f27` -> `#14171d` vertical fill, `1px` top-edge catch-light, `#2ea89c` or `#343a47` border, and `#f2f1ec` text).

### Inputs & Selects
- **Style:** `#121417` or `#0c0e12` fill, 1px `#232730` border, `8px` radius, `16px` (`text-base`) font size on mobile (`12px-14px` on `sm+`) to prevent iOS Safari focus zoom.
- **Focus:** `2px` `#2ea89c` outline (`outline-offset: 2px`) or `#2ea89c` border shift.

### Custom Chart Tooltip (`ChartTooltip`)
- **Style:** `#1b1f27` elevated card with `#343a47` 1px border, specular top catch-light, `8px` radius, `font-num` date header separated by a `#232730` hairline, and aligned color-dot metric rows.

### Navigation (`Sidebar`)
- **Style:** `#0c0e12` full-height rail with `#232730` right hairline, `.anodized-active` pill, `#2ea89c` active icon, and 2-step shortlist clear confirmation.

## Do's and Don'ts

### Do:
- **Do** use `font-num` (`JetBrains Mono` + `tabular-nums`) for every financial figure, percentage, NAV, ratio, and scheme code.
- **Do** pair `Direct`/`Regular` and `Growth`/`IDCW` micro-badges with fund names and compact inline capture bars (`#34b89a` / `#d96b78`) inside Up/Down Capture cells.
- **Do** display Nifty 50 benchmark, 6% risk-free rate, and informational/non-advisory disclaimers on analytical views.

### Don't:
- **Don't** add heavy `backdrop-blur` glassmorphism cards, decorative eyebrow kickers, gradient text, or one-sided accent border bars.
- **Don't** hard-code off-palette hex colors in components; reference `globals.css` tokens or `src/lib/chartTheme.ts`.
- **Don't** drop below `44x44px` touch targets on `< 768px` viewports or `pointer: coarse` devices.
