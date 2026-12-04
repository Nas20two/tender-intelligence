"use client"

import { ArrowRight, FileCheck2, Layers, Building2 } from "lucide-react"
import Link from "next/link"
import EmailCaptureForm from "@/components/EmailCaptureForm"

export default function PremiumPage() {
  const engagements = [
    {
      icon: Layers,
      title: "White-Label Partner Feed",
      desc: "Weekly or monthly Federal renewal slices branded for advisory firms and bid consultancies — every row verified against AusTender findById.",
      tag: "Advisory Partners",
    },
    {
      icon: FileCheck2,
      title: "Tailored Pilot Slice",
      desc: "A scoped Federal AusTender slice matched to 1–2 capability areas or target agencies so your team can evaluate real pipeline before committing.",
      tag: "Low-Friction Start",
    },
    {
      icon: Building2,
      title: "Private Pipeline Integration",
      desc: "Automated expiry feeds, agency spend context, and reporting deployed cleanly inside your own workflow.",
      tag: "Custom Build",
    },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="py-16 px-4 text-center max-w-2xl mx-auto border-b border-[#D6CFC2]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6D46] mb-3">
          nasyhub · Consulting &amp; Partner Slices
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary mb-4">
          Tailored Pre-RFT Federal Intelligence
        </h1>
        <p className="text-base text-muted-foreground mb-8 leading-relaxed">
          Filtered Federal contract expiry slices with incumbent supplier, scope, amended value provenance, and clickable AusTender links. Pricing is scoped per engagement.
        </p>

        {/* Request Form */}
        <div className="bg-card border border-[#D6CFC2] rounded-xl p-6 max-w-md mx-auto">
          <p className="text-sm text-muted-foreground mb-5">
            Leave your work email to scope a verified Federal slice for your capability areas.
          </p>
          <EmailCaptureForm source="ti-advisory-inquiry" />
        </div>
      </section>

      {/* Engagement Options */}
      <section className="max-w-4xl mx-auto px-4 py-14">
        <h2 className="text-xl font-bold text-primary text-center mb-8">How We Work Together</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {engagements.map((item, i) => (
            <div key={i} className="border border-[#D6CFC2] bg-card rounded-xl p-5 space-y-3">
              <div className="inline-flex p-2 rounded-lg bg-background border border-[#D6CFC2]">
                <item.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6D46]">{item.tag}</p>
                <h3 className="font-semibold text-primary mt-0.5">{item.title}</h3>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/tenders"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            Browse live Federal contracts <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  )
}
