"use client"

import Link from "next/link"
import { ArrowRight, FileText, CalendarClock, Search, ExternalLink, Database, CheckCircle2 } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="py-20 px-4 text-center max-w-3xl mx-auto">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-cyan-700 shadow-lg">
            <FileText className="w-8 h-8 text-white" />
          </div>
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-700 mb-2">
          nasyhub
        </p>
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Tender Intelligence
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          Pre-RFT Australian Federal procurement intelligence.<br />
          Track expiring contracts, incumbent suppliers, and live Approaches to Market — every row linked to its public AusTender OCDS record.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-100 dark:bg-cyan-900/40 text-cyan-800 dark:text-cyan-300 rounded-full text-sm">
            <Database className="w-3.5 h-3.5" /> Live AusTender OCDS API
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 rounded-full text-sm">
            <CheckCircle2 className="w-3.5 h-3.5" /> 100% Source-Linked (findById)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full text-sm">
            <CalendarClock className="w-3.5 h-3.5" /> Federal Live · States Scoped on Request
          </span>
        </div>
      </section>

      {/* Capabilities */}
      <section className="max-w-5xl mx-auto px-4 pb-20 space-y-6">
        <h2 className="text-2xl font-bold text-center mb-8">What Is Live Today</h2>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Expiring / Renewal Intelligence */}
          <div className="rounded-xl border bg-card p-6 hover:shadow-lg transition-shadow space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-100 dark:bg-cyan-900/50">
                <Search className="w-5 h-5 text-cyan-700" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Federal Contract &amp; Expiry Intelligence</h3>
                <p className="text-sm text-muted-foreground">Incumbent + expiry + scope + amendment provenance</p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-cyan-600 mt-0.5 shrink-0" />
                Live Federal AusTender OCDS records resolved via <code className="text-xs">findById/&lt;CN_ID&gt;</code>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-cyan-600 mt-0.5 shrink-0" />
                Filter by keyword, incumbent supplier, agency, value band, and expiry window
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-cyan-600 mt-0.5 shrink-0" />
                Zero unverified rows — missing values are excluded and counted transparently
              </li>
            </ul>
            <div className="flex items-center gap-4 pt-1">
              <Link
                href="/tenders"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-700 hover:text-cyan-800"
              >
                Browse contracts <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/ti"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-800"
              >
                Interactive search <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Open Approaches to Market */}
          <div className="rounded-xl border bg-card p-6 hover:shadow-lg transition-shadow space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50">
                <CalendarClock className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Open Approaches to Market (ATM)</h3>
                <p className="text-sm text-muted-foreground">Live Federal tenders currently accepting submissions</p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                Live Federal ATM feed parsed from AusTender
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                Closing-date urgency indicators and agency/category filtering
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                Direct links back to public AusTender listings
              </li>
            </ul>
            <Link
              href="/tenders/open"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              View open tenders <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Scope & Partner Note */}
      <section className="py-14 px-4 bg-muted/30 border-t">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h2 className="text-xl font-bold">Tailored Pre-RFT Slices by nasyhub</h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            Need a filtered Federal renewal slice for your capability areas or advisory clients?
            Every delivered row is verified against the public AusTender OCDS API with clickable CN ID provenance.
            Federal AusTender is live today; state portals (NSW, VIC, QLD) are scoped per engagement.
          </p>
          <Link
            href="/tenders"
            className="inline-flex items-center gap-1 text-sm font-medium text-cyan-700 hover:text-cyan-800"
          >
            Request a tailored slice <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center text-xs text-muted-foreground border-t">
        <p>nasyhub Tender Intelligence · Data sourced from AusTender OCDS API (Open Contracting Data Standard)</p>
        <p className="mt-1">Federal Government contracts live today · www.nasyhub.com</p>
      </footer>
    </div>
  )
}
