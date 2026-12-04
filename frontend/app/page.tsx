"use client"

import Link from "next/link"
import { ArrowRight, FileText, CalendarClock, Search, ExternalLink, Database, CheckCircle2 } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero — nasyhub Gallery alabaster + bronze hairline */}
      <section className="py-16 md:py-20 px-4 text-center max-w-3xl mx-auto border-b border-[#D6CFC2]">
        <div className="flex items-center justify-center mb-5">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-primary-foreground">
            <FileText className="w-6 h-6" />
          </div>
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6D46] mb-2">
          nasyhub · Consulting Intelligence
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary mb-4">
          Tender Intelligence
        </h1>
        <p className="text-base md:text-lg text-muted-foreground mb-8 leading-relaxed">
          Pre-RFT Australian Federal procurement intelligence.<br />
          Track expiring contracts, incumbent suppliers, and live Approaches to Market — every row linked directly to its public AusTender OCDS record.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-card border border-[#D6CFC2] text-primary rounded-full text-xs font-medium">
            <Database className="w-3.5 h-3.5 text-[#8A6D46]" /> Live AusTender OCDS API
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-card border border-[#D6CFC2] text-primary rounded-full text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#8A6D46]" /> 100% Source-Linked (findById)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-card border border-[#D6CFC2] text-muted-foreground rounded-full text-xs font-medium">
            <CalendarClock className="w-3.5 h-3.5 text-[#8A6D46]" /> Federal Live · States Scoped on Request
          </span>
        </div>
      </section>

      {/* Capabilities */}
      <section className="max-w-5xl mx-auto px-4 py-14 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A6D46] font-semibold">Live Capabilities</p>
          <h2 className="text-2xl font-bold text-primary">What Is Live Today</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Expiring / Renewal Intelligence */}
          <div className="rounded-xl border border-[#D6CFC2] bg-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-background border border-[#D6CFC2]">
                <Search className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-primary">Federal Contract &amp; Expiry Intelligence</h3>
                <p className="text-sm text-muted-foreground">Incumbent + expiry + scope + amendment provenance</p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Live Federal AusTender OCDS records resolved via <code className="text-xs text-foreground">findById/&lt;CN_ID&gt;</code>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Filter by keyword, incumbent supplier, agency, value band, and expiry window
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Zero unverified rows — missing values are excluded and counted transparently
              </li>
            </ul>
            <div className="flex items-center gap-5 pt-2 border-t border-border">
              <Link
                href="/tenders"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                Browse contracts <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/ti"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
              >
                Interactive search <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Open Approaches to Market */}
          <div className="rounded-xl border border-[#D6CFC2] bg-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-background border border-[#D6CFC2]">
                <CalendarClock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-primary">Open Approaches to Market (ATM)</h3>
                <p className="text-sm text-muted-foreground">Live Federal tenders currently accepting submissions</p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Live Federal ATM feed parsed from AusTender
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Closing-date urgency indicators and agency/category filtering
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="w-3.5 h-3.5 text-[#8A6D46] mt-0.5 shrink-0" />
                Direct links back to public AusTender listings
              </li>
            </ul>
            <div className="pt-2 border-t border-border">
              <Link
                href="/tenders/open"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                View open tenders <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Scope & Partner Note */}
      <section className="py-14 px-4 bg-card border-t border-[#D6CFC2]">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h2 className="text-xl font-bold text-primary">Tailored Pre-RFT Slices by nasyhub</h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            Need a filtered Federal renewal slice for your capability areas or advisory clients?
            Every delivered row is verified against the public AusTender OCDS API with clickable CN ID provenance.
            Australian Federal procurement (AusTender) live today. State portals — NSW, VIC, QLD, WA, SA, TAS, ACT, NT — can be added, scoped per engagement.
          </p>
          <Link
            href="/tenders"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Request a tailored slice <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center text-xs text-muted-foreground border-t border-border">
        <p>nasyhub · Tender Intelligence · Data sourced from AusTender OCDS API (Open Contracting Data Standard)</p>
        <p className="mt-1">Federal Government contracts live today · www.nasyhub.com</p>
      </footer>
    </div>
  )
}
