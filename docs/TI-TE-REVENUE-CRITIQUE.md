---
title: "TI/TE Revenue Gap Analysis — Severity-Ranked Critique"
tags: [product-critique, revenue, ti, te]
status: active
created: 2026-11-02
author: VEX
---

# TI/TE Revenue Gap Analysis

**Scope:** Stress-test Tender Intelligence (TI) and Tender Evaluator (TE) as revenue-driving products.  
**Method:** Code review + product doc audit against the stated positioning: *"dual-sided, no SaaS, consulting/outreach revenue"*.  
**Sources:** `Nas20two/tender-intelligence` @ `main` (75c69ca), `Nas20two/client-hunter` @ `main` (f0e867a), `product-context/TENDER_INTELLIGENCE.md`, `outreach/unified-ti-te-pitch.md`.

---

## Executive Summary

TI/TE as they exist today **cannot convert a visitor into revenue**. The core value propositions in the pitch deck are either broken (TI shows awarded contracts, not open tenders) or faked (TE "extracts criteria" from a hardcoded list, not from uploaded RFTs). There is no consultative sales path on the site — no booking, no pricing, no qualification flow. The products are demo-ware that impresses at first glance and collapses under actual use.

**Bottom line:** A prospect who follows the pitch flow ("try the free demo" → upload an RFT → evaluate compliance) will hit a wall within 60 seconds. That wall costs deals.

---

## 🔴 Critical — Revenue Blockers

### G1. TI Shows Awarded Contracts, Not Open Tenders

**Claim:** *"Tender Intelligence — monitors AusTender + all state portals in real-time. Surfaces opportunities matched to your capability set before competitors see them."* (`unified-ti-te-pitch.md:20`)

**Reality:** The `searchAusTender` function hits the AusTender OCDS `findByDates/contractPublished` endpoint. This returns **Contract Notices** — i.e., contracts that have already been awarded. The code explicitly documents what it does *not* return:

> *"What it does NOT provide: Open Approaches to Market (ATM) — those require login on AusTender"*  
> — `frontend/lib/search-austender.ts:12-15`

The `/tenders` page calls `searchAusTender('', 30)` (`frontend/app/tenders/page.tsx:48`) and renders "Recently Published Contracts" with a "Published" badge. These are not tenders a bidder can pursue. They are historical awards.

**Why this kills revenue:** A System Integrator visiting tenders.nasyhub.com to "find tenders to bid on" sees contracts that closed weeks ago. The product literally cannot do what the pitch promises. When they realise this (30 seconds of scrolling), credibility is destroyed.

**Fix:** Integrate AusTender's open ATM feed (requires AusTender login/API key) or scrape state portal open tender listings. Until then, stop pitching TI as a discovery tool.

**Revenue impact:** **CRITICAL** — without open tenders, TI has no product-market fit.

---

### G2. No State Portal Integration Despite Marketed Claims

**Claim:** The product brief states TI scans *"AusTender and state government portals (NSW, QLD, VIC, WA, SA)"* (`product-context/TENDER_INTELLIGENCE.md:11`). The `/tenders` SEO page lists them all (`frontend/app/tenders/page.tsx:256-261`).

**Reality:** Only the federal AusTender OCDS API is wired. No state adapters exist. The `client-hunter` repo has AusTender CN/ATM parsers but they are not integrated into the TI frontend.

**Fix:** Build and integrate state portal adapters. The `client-hunter` repo's `austender-atm.ts` and `austender-cn.ts` are a start but need to be wired into the TI search pipeline.

**Revenue impact:** **HIGH** — state tenders are ~50% of the addressable market for SIs like Brennan IT, Datacom, Atturra. Missing them means the pitch is half-empty.

---

### G3. TE "Criteria Extraction" Is Fake — Hardcoded Generic Gates

**Claim:** *"Upload an RFT, and AI checks your compliance score, identifies gaps, and estimates win probability"* (`unified-ti-te-pitch.md:23`). The TE page says "Upload RFT PDF to auto-fill value" (`frontend/app/te/page.tsx:525`).

**Reality:** The `extract_criteria` API (`frontend/app/api/te/route.ts:63-109`) does not parse the uploaded PDF. It returns a **hardcoded array** of 13 generic compliance gates (CPR 4, ISO 27001, insurance, WHS, etc.) with static weights. The PDF upload only regex-matches a dollar value from the text (`frontend/app/te/page.tsx:244-255`).

The criteria are identical regardless of whether the RFT is for cybersecurity services, construction, or catering. A Defence RFT and a Health RFT produce the same gate list.

**Why this kills revenue:** When a prospect uploads their actual RFT and gets a generic checklist that ignores the document's actual evaluation criteria, they know immediately the tool is useless for real work.

**Fix:** Build real RFT parsing — extract specific evaluation criteria, mandatory requirements, weightings, and response formats from the uploaded document. This requires either (a) a robust document parser + LLM extraction pipeline, or (b) integration with procurement portal structured data.

**Revenue impact:** **CRITICAL** — TE without real criteria extraction is a compliance calculator for a fictional tender.

---

### G4. Zero Revenue Conversion Path on the Site

**Reality:** There is no "Book a consultation", "Request a quote", "Contact us", or "Talk to an expert" anywhere on tenders.nasyhub.com. The only capture mechanism is an email form that:

1. Accepts an email address (`frontend/components/EmailCaptureForm.tsx:12-32`)
2. POSTs to `/api/lead-capture` (`frontend/app/api/lead-capture/route.ts:50-126`)
3. Sends a Resend email to `ti@nasyhub.com` with a basic HTML table
4. **No CRM integration, no automated follow-up, no calendar booking, no qualification questions**

The `/premium` page (`frontend/app/premium/page.tsx:1-116`) is a waitlist for "Coming Soon" features (weekly alerts, saved searches, export). There is no pricing, no Stripe checkout button, no productised service offering. The README claims Stripe integration exists (`README.md:93`) but no Stripe routes are in the codebase.

**Why this kills revenue:** A prospect who likes the demo has no next step. They cannot buy, book, or even request contact. The pitch says "Worth 15 minutes to see the full picture?" but the site offers no way to *take* that 15 minutes.

**Fix:**
- Add a "Book 15-min consultation" Calendly (or similar) link above the fold on `/` and `/about`
- Replace the premium waitlist with a consulting package page (e.g., "Tender Intelligence Assessment — $2,500")
- Add a qualification form: company size, tender volume, current tools, budget
- Route leads into a CRM (HubSpot, Pipedrive) with automated follow-up sequences

**Revenue impact:** **CRITICAL** — a site with no conversion path is a billboard, not a funnel.

---

## 🟡 Major — Significant Friction, Reduced Conversion

### G5. TI `/ti` Chat Is Demo-Ware With Mock Data

**Reality:** The "AI-powered" chat interface at `/ti` (`frontend/app/ti/page.tsx:1-177`) loads with:
- `mockTenderData` as the default tender (`frontend/app/ti/page.tsx:16-36`) — a fake NSW cybersecurity tender
- A mock `approvalItem` for email drafting (`frontend/app/ti/page.tsx:39-47`) — pre-populated with fictional tenders
- Fake HITL approval buttons that just update local React state (`frontend/app/ti/page.tsx:110-118`) — no actual email is sent

The chat API (`frontend/app/api/chat/route.ts:11-118`) does basic keyword routing (`cyber` → `cybersecurity`, `cloud` → `cloud`, etc.) and calls `searchAusTender`. There is no AI analysis in the chat flow — it just returns search results formatted as markdown.

The `/analyze` API (`frontend/app/api/analyze/route.ts:44-160`) uses OpenRouter when configured, but falls back to `generateMockAnalysis()` which produces generic templated output (`frontend/app/api/analyze/route.ts:180-244`). Without an OpenRouter key, all "AI analysis" is mock.

**Fix:** Remove all mock data and fake flows. Wire real tender search as the default state. Make the HITL email approval actually queue a draft email via the lead-capture API or a real email service. Stop claiming "AI-powered" when the analysis is templated fallback.

**Revenue impact:** **MEDIUM** — undermines credibility when prospects demo the product and encounter fictional data.

---

### G6. TE Compliance Scoring Is Rudimentary Keyword Matching

**Reality:** The `check_compliance` handler (`frontend/app/api/te/route.ts:112-156`) evaluates evidence with:

```typescript
const hasMatch = patterns.length === 0 || patterns.some((p: string) => {
  const words = p.split(/\s+/);
  const hits = words.filter((w: string) => text.includes(w));
  return hits.length >= Math.ceil(words.length / 2);
});
```

This is 50% keyword overlap matching. It does not understand context, verify certifications against registries, or assess evidence quality. The scores in the UI are hardcoded: compliant = 85, needs_human_review = 55, non_compliant = 65 (`frontend/app/te/page.tsx:338-343`). The actual criteria weights (e.g., 20% for CPR 4) are not used in scoring.

**Fix:** Use an LLM for semantic compliance evaluation. Integrate with real verification sources (ABN lookup, ASIC company search, ISO certification registries). Weight scores by the actual criteria weights from the RFT.

**Revenue impact:** **MEDIUM** — weak scoring makes TE unusable for serious procurement teams. A demo to a council procurement officer will fail when they see shallow keyword matching.

---

### G7. No User Accounts, Persistence, or Alert Infrastructure

**Reality:** The email capture form promises "Get Weekly Tender Alerts" (`frontend/app/tenders/page.tsx:274-278`). There is:
- No user authentication
- No database of search preferences
- No scheduler/cron to send alerts
- No saved searches or watchlists

The premium page lists these as "Coming Soon" (`frontend/app/premium/page.tsx:8-33`). The lead-capture API just logs emails to console and sends a one-off Resend notification.

**Fix:** Build auth (Clerk/Auth0), user preference storage, and a scheduled alert pipeline (Vercel Cron, GitHub Actions, or similar). Until then, remove the "Weekly Tender Alerts" promise — it's false advertising.

**Revenue impact:** **MEDIUM** — kills recurring engagement and any subscription revenue model.

---

### G8. TE Is Not Actually MCP-Deployable

**Claim:** *"Both tools deploy via MCP inside your environment — your data, your infra"* (`unified-ti-te-pitch.md:82`).

**Reality:** The TE engine is a Next.js API route at `/api/te` (`frontend/app/api/te/route.ts:1-5`). The actual MCP servers (`mcp-server.js`, `mcp-server-http.js`) only expose `search_austender` — no TE tools (`extract_criteria`, `check_compliance`, etc.) are registered as MCP tools.

A client cannot deploy TE in their infrastructure via MCP. It only runs on Vercel.

**Fix:** Extract the TE engine into a standalone Node.js MCP server that registers all five TE actions as tools. Package it for on-prem deployment (Docker image + env config).

**Revenue impact:** **MEDIUM** — "no data leaves your infra" is the key security differentiator. If TE only runs on Vercel, the pitch to security-conscious government SIs is false.

---

### G9. Stripe Integration Claimed but Not Implemented

**Reality:** The README states:
- *"Premium: Unlimited searches, saved watchlists, weekly email alerts ($19/mo)"* (`README.md:15`)
- *"Payments: Stripe (Checkout Sessions, Webhooks)"* (`README.md:93`)
- *"Set in Vercel env: STRIPE_SECRET_KEY, STRIPE_TI_PRICE_ID"* (`README.md:86`)

No Stripe routes (`/api/stripe/*`), no checkout button, no webhook handler, and no price ID references exist in the codebase. The `/premium` page has no payment flow — only an email waitlist.

**Fix:** Either implement Stripe checkout + webhook handling, or remove all Stripe/premium pricing claims from the README and site.

**Revenue impact:** **MEDIUM** — false advertising on pricing damages trust when prospects look for a purchase path and find none.

---

## 🟢 Minor — Polish, Trust, Optimisation

### G10. Reckoner Risk Data Is Static and Stale

**Reality:** The Reckoner risk layer (`frontend/lib/reckoner-risk.ts:1-319`) pulls from `data/reckoner-risk-layer.json`, last updated `2026-05-29` with 38 findings (`data/reckoner-risk-layer.json:6`). This is hardcoded JSON, not refreshed from an API.

For a tool positioning itself as "real-time intelligence", stale data undermines credibility.

**Fix:** Automate refresh from Reckoner API or scheduled scrape. Cache with TTL.

**Revenue impact:** **LOW** — nice-to-have differentiation, not a core revenue driver.

---

### G11. Rate Limiter Is Per-Instance, Not Global

**Reality:** The rate limiter (`frontend/lib/rate-limit.ts:32`) uses an in-memory `Map`. On Vercel's serverless architecture, this is per-instance, not global. A determined actor can bypass limits by triggering cold starts across multiple regions.

**Fix:** Move rate limiting to Redis (Upstash/Vercel KV) or Vercel Edge Config.

**Revenue impact:** **LOW** — cost protection, not revenue generation.

---

### G12. SEO Pages Over-Promise "AI-Powered Analysis"

**Reality:** The `/tenders` landing page claims *"AI-powered tender analysis & win probability"* (`frontend/app/page.tsx:60`). The category pages claim *"AI-powered bid analysis, win probability scoring, compliance checking"* (`frontend/app/tenders/[category]/page.tsx:177-183`).

The actual browse experience is keyword search + basic filtering. No AI is involved until a user clicks through to `/ti` and triggers the analyze API — and even that is often mock analysis.

**Fix:** Either add real AI summaries to browse/category pages, or remove the claims.

**Revenue impact:** **LOW** — trust erosion when expectations are set and not met.

---

## Summary Table

| # | Gap | Severity | Fix Complexity | Revenue Impact |
|---|-----|----------|----------------|----------------|
| G1 | TI shows awarded contracts, not open tenders | 🔴 | High (needs ATM integration) | Critical |
| G2 | No state portal integration | 🔴 | High (5 portal adapters) | High |
| G3 | TE criteria extraction is fake (hardcoded) | 🔴 | High (RFT parser + LLM pipeline) | Critical |
| G4 | Zero revenue conversion path on site | 🔴 | Low (Calendly + form + CRM) | Critical |
| G5 | TI `/ti` chat is demo-ware with mock data | 🟡 | Medium (remove mocks, wire real data) | Medium |
| G6 | TE compliance scoring is keyword matching | 🟡 | Medium (LLM semantic eval) | Medium |
| G7 | No user accounts, persistence, or alerts | 🟡 | High (auth + DB + scheduler) | Medium |
| G8 | TE is not actually MCP-deployable | 🟡 | Medium (extract MCP server) | Medium |
| G9 | Stripe integration claimed but not built | 🟡 | Low (implement or remove claims) | Medium |
| G10 | Reckoner risk data is stale | 🟢 | Low (automated refresh) | Low |
| G11 | Rate limiter is per-instance | 🟢 | Low (Redis-based) | Low |
| G12 | SEO over-promises AI analysis | 🟢 | Low (copy change) | Low |

---

## Recommended Priority Order

1. **Stop the bleeding:** Fix G4 (add conversion path) *immediately* — even a Calendly link and a "Consulting Services" page turns the site from a billboard into a funnel.
2. **Fix the product-market fit:** G1 (open tenders) and G3 (real criteria extraction) are prerequisites for any paid engagement. Without them, demos fail.
3. **Build credibility:** G5 (remove mock data), G9 (remove false Stripe claims), G12 (remove false AI claims) — stop over-promising.
4. **Expand the market:** G2 (state portals) and G8 (MCP deployment) unlock the full pitch.
5. **Monetisation infrastructure:** G7 (user accounts + alerts) and G6 (real scoring) enable recurring revenue.

---

*Report generated by VEX, 2026-11-02. All file paths and line numbers reference commit `75c69ca` on `Nas20two/tender-intelligence`.*
