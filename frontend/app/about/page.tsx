"use client"

import { FileText, Database, CheckCircle, ArrowRight, Code2, CalendarClock } from "lucide-react"
import Link from "next/link"

export default function AboutPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8 min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="text-center space-y-3 pt-8 pb-6 border-b border-[#D6CFC2]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6D46]">
          nasyhub
        </p>
        <h1 className="text-3xl font-bold text-primary">About Tender Intelligence</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-sm md:text-base">
          Pre-RFT Australian Federal procurement intelligence — verifying expiring contracts, incumbent suppliers, and live Approaches to Market directly from public AusTender records.
        </p>
      </div>

      {/* Data Provenance */}
      <div className="rounded-xl border border-[#D6CFC2] bg-card p-6 space-y-3">
        <h2 className="font-semibold text-lg text-primary flex items-center gap-2">
          <Database className="w-5 h-5 text-[#8A6D46]" />
          Data Provenance &amp; Accuracy Gate
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Every Federal contract row is discovered via the public AusTender OCDS API (<code className="text-xs text-foreground">api.tenders.gov.au/ocds</code>) using <code className="text-xs text-foreground">contractEnd</code> expiry windows and resolved authoritatively via <code className="text-xs text-foreground">findById/&lt;CN_ID&gt;</code> — including amended notices (<code className="text-xs text-foreground">-A1</code>, <code className="text-xs text-foreground">-A2</code>, <code className="text-xs text-foreground">-A4</code>).
        </p>
        <ul className="space-y-2 text-sm pt-1">
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-[#8A6D46] mt-0.5 shrink-0" />
            <span className="text-muted-foreground">Every row carries its exact CN ID, clickable live AusTender OCDS link, and value source provenance.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-[#8A6D46] mt-0.5 shrink-0" />
            <span className="text-muted-foreground">Records missing supplier or monetary provenance are excluded and counted — never guessed.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-[#8A6D46] mt-0.5 shrink-0" />
            <span className="text-muted-foreground">Australian Federal procurement (AusTender) live today. State portals — NSW, VIC, QLD, WA, SA, TAS, ACT, NT — can be added, scoped per engagement.</span>
          </li>
        </ul>
      </div>

      {/* Live Modules */}
      <div className="rounded-xl border border-[#D6CFC2] bg-card p-6 space-y-4">
        <h2 className="font-semibold text-lg text-primary flex items-center gap-2">
          <Code2 className="w-5 h-5 text-[#8A6D46]" />
          Live Modules
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 bg-background border border-border rounded-lg space-y-1.5">
            <p className="font-semibold text-primary flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#8A6D46]" />
              Federal Contract &amp; Expiry Feed
            </p>
            <p className="text-xs text-muted-foreground">
              Browse and filter expiring Federal contracts by keyword, incumbent supplier, agency, and value band.
            </p>
            <Link href="/tenders" className="text-primary hover:underline text-xs font-medium inline-flex items-center gap-1 pt-1">
              Browse contracts <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-4 bg-background border border-border rounded-lg space-y-1.5">
            <p className="font-semibold text-primary flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#8A6D46]" />
              Open Approaches to Market
            </p>
            <p className="text-xs text-muted-foreground">
              Live Federal ATMs currently open for submission, with closing-date urgency filters.
            </p>
            <Link href="/tenders/open" className="text-primary hover:underline text-xs font-medium inline-flex items-center gap-1 pt-1">
              View open tenders <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-muted-foreground pb-8 pt-4 border-t border-border">
        <p>nasyhub · Data sourced from AusTender OCDS API (Open Contracting Data Standard)</p>
        <p className="mt-1">www.nasyhub.com</p>
      </footer>
    </div>
  )
}
