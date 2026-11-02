---
title: "Open Tenders — Design Spec"
tags: [design, ti, tenders, ux]
status: active
created: 2026-11-02
---

# Open Tenders — Design Spec

## Problem Statement

TI today surfaces **awarded contracts** on `/tenders`. A visitor can see what the government *bought*, but has no view of what they can actually **bid on**. The revenue loop is broken: discovery → interest → "sorry, this already closed."

We are adding a live **open-tender feed** (AusTender ATM + state portals). The design must make a visitor instantly see live opportunities that match their business and act before the close date.

## Job-to-be-Done

> *"As a business development manager, I want to see only the tenders that are currently open for submission, filter them to my industry and capability, and know exactly how long I have left to respond — so I can decide which ones to bid on today."*

## Design Principles

1. **Urgency first** — the close date is the most important signal. It must be visible at a glance and color-coded by severity.
2. **Scan, then drill** — a visitor scans a list of 20–50 tenders quickly. Density and scannability beat whitespace.
3. **Zero dead ends** — every filter state must have a clear empty state with a one-click reset.
4. **Mobile parity** — half of government tender research happens on mobile (between meetings, on site). The filter bar collapses elegantly.

## Data Shape

```ts
interface OpenTender {
  sourceId: string;    // CN ID or portal reference
  title: string;       // Tender title
  agency: string;      // Procuring entity
  category: string;    // Normalised category name
  closeDate: string;   // ISO 8601 — e.g. "2025-03-15T17:00:00+11:00"
  sourceUrl: string;   // Deep link to AusTender / state portal ATM page
  description: string; // Short description
  lastUpdated: string; // ISO 8601
}
```

## Page Structure: `/tenders/open`

### 1. Hero Bar
- H1: "Open Tenders" + live pulse dot
- Subhead: "{N} live opportunities you can bid on right now"
- One-line search input (debounced, filters title + agency + description)

### 2. Filter Bar (sticky on scroll)
- **Category pills** — horizontal scroll on mobile, toggle chips. Derived from live data.
- **Agency select** — searchable dropdown of unique agencies in the current result set.
- **Sort** — Closest deadline first (default) | Recently updated.
- **Active filter tags** — removable chips showing current selections + "Clear all".

### 3. Tender Grid
- Card layout (single column mobile, 2-col desktop)
- Each card contains:
  - **Title** (linked to `sourceUrl`, opens in new tab)
  - **Agency badge** — muted style
  - **Category badge** — coloured by category
  - **Countdown pill** — dynamic, updates every minute
    - `> 7 days` — green "{N} days left"
    - `3–7 days` — amber "{N} days left"
    - `< 3 days` — red "{N}h left" (switches to hours)
    - `closed` — grey "Closed"
  - **Description** — 2-line clamp
  - **Location / last updated** — small text below agency

### 4. Empty State
- Illustration: magnifying glass + calendar icon (Lucide)
- Headline: "No open tenders match your filters"
- Body: "Try removing one filter or searching with a broader keyword."
- CTA: "Clear all filters" button (primary)
- Secondary link: "Browse all categories →"

### 5. Footer CTA
- "Get alerts before deadlines" — email capture mini-form

## Countdown Logic

```ts
function getUrgency(closeDate: string): Urgency {
  const hours = differenceInHours(parseISO(closeDate), now);
  if (hours < 0) return { level: 'closed', label: 'Closed' };
  if (hours < 72) return { level: 'critical', label: `${hours}h left` };
  const days = Math.ceil(hours / 24);
  if (days <= 7) return { level: 'warning', label: `${days} days left` };
  return { level: 'normal', label: `${days} days left` };
}
```

Color tokens:
- `normal` → `bg-green-100 text-green-700`
- `warning` → `bg-amber-100 text-amber-700`
- `critical` → `bg-red-100 text-red-700`
- `closed` → `bg-slate-100 text-slate-500`

## Interaction Notes

- URL query params sync: `?category=ict&agency=ATO&q=cloud` so a filtered view is shareable.
- Debounce search input at 200 ms.
- Category pills show counts: "ICT (12)".
- Agency dropdown updates its options when category filters change (intersection, not union).

## Accessibility

- Countdown uses `aria-live="polite"` with a 60-second update interval.
- Filter pills are `role="button"` with `aria-pressed` state.
- Empty state is announced via `aria-live="assertive"` when filters yield zero results.

## Out of Scope (v1)

- Saved searches / alerts (premium feature, link to `/premium`)
- Calendar export (.ics)
- Tender detail drawer (cards link directly to portal)
- Real-time WebSocket push (polling acceptable for v1)

## Mock Data Strategy

Because live ATM data requires portal login, v1 uses mock data shaped exactly like the production feed. The mock set contains 20 open tenders across 9 categories with staggered close dates (some imminent, some distant) to exercise all urgency states and filter combinations.
