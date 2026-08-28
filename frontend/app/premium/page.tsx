"use client"

import { useState } from "react"
import { Shield, Sparkles, ArrowRight, Check, Clock, Mail, Bell, Download } from "lucide-react"
import Link from "next/link"

export default function PremiumPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleJoinWaitlist = async () => {
    if (!email || !email.includes('@')) return
    setLoading(true)

    try {
      await fetch('/api/lead-capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'ti-waitlist' }),
      })
    } catch (e) {
      // Silently fail — email can be captured later
    }
    setSubmitted(true)
    setLoading(false)
  }

  const upcomingFeatures = [
    {
      icon: Bell,
      title: 'Weekly Email Alerts',
      desc: 'Get matching tenders delivered to your inbox every Monday.',
      status: 'Coming soon',
    },
    {
      icon: Clock,
      title: 'Saved Searches & Watchlists',
      desc: 'Save your search criteria and track tenders over time.',
      status: 'Coming soon',
    },
    {
      icon: Download,
      title: 'Export & Share',
      desc: 'Export tender data to CSV/PDF and share with your team.',
      status: 'Coming soon',
    },
    {
      icon: Sparkles,
      title: 'Deep AI Analysis',
      desc: 'Advanced win probability, compliance scoring, and deviation detection.',
      status: 'Coming soon',
    },
  ]

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 dark:bg-slate-950/95 backdrop-blur">
        <div className="max-w-5xl mx-auto flex h-14 items-center px-4">
          <Link href="/tenders" className="flex items-center gap-2 font-bold text-sm">
            <Shield className="w-5 h-5 text-blue-600" />
            Tender Intelligence
          </Link>
          <div className="ml-auto">
            <Link href="/tenders" className="text-sm text-muted-foreground hover:text-foreground">
              ← Browse Tenders
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 px-4 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium mb-4">
          <Sparkles className="w-4 h-4" />
          Premium — Coming Soon
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Premium Features Are on the Way
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          We&apos;re building saved searches, email alerts, and deep AI analysis. 
          Join the waitlist to be the first to know when they launch.
        </p>

        {/* Waitlist CTA */}
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-8 max-w-md mx-auto shadow-lg">
          {!submitted ? (
            <>
              <div className="flex items-center justify-center gap-2 mb-6">
                <Mail className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-lg">Join the Waitlist</span>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Get early access and a launch discount when Premium ships.
              </p>
              <div className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinWaitlist()}
                />
                <button
                  onClick={handleJoinWaitlist}
                  disabled={!email || loading}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 px-6 rounded-xl hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Joining...' : (
                    <>
                      Join the Waitlist
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 mb-4">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">You&apos;re on the list!</h3>
              <p className="text-sm text-muted-foreground">
                We&apos;ll email you at <strong>{email}</strong> when Premium launches.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* What's Coming */}
      <section className="max-w-3xl mx-auto px-4 pb-20">
        <h2 className="text-2xl font-bold text-center mb-8">What&apos;s Coming in Premium</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {upcomingFeatures.map((f, i) => (
            <div key={i} className="border rounded-xl p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
                  <f.icon className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{f.desc}</p>
                  <span className="inline-block mt-2 text-xs font-medium text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded-full">
                    {f.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            In the meantime, all current features are free to use:
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <span className="text-xs px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">Unlimited tender search</span>
            <span className="text-xs px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">AI-powered analysis</span>
            <span className="text-xs px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">Tender Evaluator</span>
          </div>
          <Link
            href="/ti"
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 mt-4"
          >
            Try the free tools now <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  )
}