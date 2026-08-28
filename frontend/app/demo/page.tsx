"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowRight, Search, Brain, BarChart3, Mail, Bell, Play, ExternalLink, Shield, Sparkles, CheckCircle, Loader2, FileText, TrendingUp, Target, Zap } from "lucide-react"

// Sample tender data from our real dataset
const sampleTenders = [
  {
    id: "CN4898210",
    title: "Enterprise AI/ML Platform",
    description: "Design and implementation of an enterprise-grade AI/ML platform for predictive analytics, natural language processing and computer vision capabilities.",
    value: "$3,750,000",
    agency: "Services Australia",
    closes: "14 Feb 2025",
    score: 94,
    category: "ICT",
    tags: ["AI", "ML", "platform"],
  },
  {
    id: "CN4898601",
    title: "Cloud Security Posture Management",
    description: "CSPM solution for continuous cloud security monitoring, compliance automation and threat detection across multi-cloud (AWS, Azure, GCP) environments.",
    value: "$1,800,000",
    agency: "ATO",
    closes: "21 Mar 2025",
    score: 91,
    category: "ICT",
    tags: ["cloud", "security", "CSPM"],
  },
  {
    id: "CN4900105",
    title: "API Management Platform",
    description: "Enterprise API management platform for government service integration, including API gateway, developer portal, analytics and security policy enforcement.",
    value: "$1,200,000",
    agency: "DTA (Digital Transformation Agency)",
    closes: "28 Mar 2025",
    score: 87,
    category: "ICT",
    tags: ["API", "integration", "DTA"],
  },
  {
    id: "CN4899102",
    title: "Government Service Delivery Portal",
    description: "Development of a unified citizen service delivery portal with identity verification, document management and case tracking.",
    value: "$2,950,000",
    agency: "Service NSW",
    closes: "7 Feb 2025",
    score: 85,
    category: "ICT",
    tags: ["portal", "government", "services"],
  },
  {
    id: "CN4899500",
    title: "Enterprise Data Lake & Analytics Platform",
    description: "Implementation of a scalable data lake architecture with real-time analytics, BI dashboards and self-service data access for 500+ users.",
    value: "$4,200,000",
    agency: "Department of Industry",
    closes: "15 Apr 2025",
    score: 82,
    category: "ICT",
    tags: ["data", "analytics", "enterprise"],
  },
  {
    id: "CN4892761",
    title: "Cybersecurity Assessment and Penetration Testing Services",
    description: "Comprehensive cybersecurity assessment, vulnerability scanning, and penetration testing services for critical government infrastructure.",
    value: "$2,450,000",
    agency: "NSW Department of Customer Service",
    closes: "31 Jan 2025",
    score: 79,
    category: "Government",
    tags: ["cybersecurity", "government", "NSW"],
  },
]

// Demo steps
const steps = [
  {
    id: "scan",
    icon: Search,
    title: "Scans all sources",
    subtitle: "AusTender + 8 state portals",
    description: "The TI agent continuously monitors AusTender, Tenders NSW, Tenders VIC, QTenders, Tenders WA, SA Tenders, Tenders Tasmania, ACT Government Tenders, and NT Tenders — every live opportunity across Australia.",
    duration: 1500,
  },
  {
    id: "analyze",
    icon: Brain,
    title: "Analyzes fit",
    subtitle: "AI-powered capability matching",
    description: "Learns your capability profile from past wins, team skills, and certifications. Scores each tender against your unique strengths — not just keywords, but semantic fit.",
    duration: 1200,
  },
  {
    id: "rank",
    icon: BarChart3,
    title: "Ranks by relevance",
    subtitle: "ClientsFit score",
    description: "Every tender gets a relevance score (0-100). The agent filters out noise, surfaces only what you can win, and tells you why.",
    duration: 1000,
  },
  {
    id: "email",
    icon: Mail,
    title: "Writes personal emails",
    subtitle: "Context-aware outreach",
    description: "Generates a personalized tender alert email with the specific tender ID, value, agency, and closing date — not a generic newsletter blast.",
    duration: 800,
  },
  {
    id: "subscribe",
    icon: Bell,
    title: "Delivers daily",
    subtitle: "Automatic, no manual search",
    description: "Every morning, new matching opportunities delivered to your inbox. No portal surfing, no spreadsheets, no missed deadlines.",
    duration: 0,
  },
]

export default function DemoPage() {
  const [activeStep, setActiveStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [animatedTenders, setAnimatedTenders] = useState<typeof sampleTenders>([])
  const [showTenders, setShowTenders] = useState(false)
  const [showEmail, setShowEmail] = useState(false)
  const [showResult, setShowResult] = useState(false)
  const [typedEmail, setTypedEmail] = useState("")
  const [subscribed, setSubscribed] = useState(false)
  const [emailInput, setEmailInput] = useState("")
  const [subscribing, setSubscribing] = useState(false)
  const [subscribeError, setSubscribeError] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  // Play through the demo
  const playDemo = () => {
    setIsPlaying(true)
    setActiveStep(0)
    setAnimatedTenders([])
    setShowTenders(false)
    setShowEmail(false)
    setShowResult(false)
    setTypedEmail("")
    setSubscribed(false)

    playStep(0)
  }

  const playStep = (index: number) => {
    setActiveStep(index)
    if (index >= steps.length) return

    if (index === 0) {
      // After scan, show tenders appearing
      setTimeout(() => {
        setShowTenders(true)
        // Animate tenders appearing one by one
        sampleTenders.forEach((tender, i) => {
          setTimeout(() => {
            setAnimatedTenders(prev => [...prev, tender])
          }, i * 200)
        })
      }, 600)
    }

    if (index === 3) {
      // Show email appearing
      setTimeout(() => {
        setShowEmail(true)
        typeEmail()
      }, 400)
    }

    if (index === 4) {
      // Show result
      setTimeout(() => {
        setShowResult(true)
      }, 500)
    }

    // Schedule next step
    if (index < steps.length - 1) {
      setTimeout(() => {
        playStep(index + 1)
      }, steps[index].duration)
    } else {
      setIsPlaying(false)
    }
  }

  const typeEmail = () => {
    const emailText = `Subject: Weekly Procurement Alert — ICT Opportunities\n\nDear Brennan IT Team,\n\nThis week's analysis identified 6 ICT opportunities matching your capability profile:\n\n1. Enterprise AI/ML Platform — $3.75M (Services Australia, closes 14 Feb)\n2. Cloud Security Posture Mgmt — $1.8M (ATO, closes 21 Mar)\n3. API Management Platform — $1.2M (DTA, closes 28 Mar)\n\n→ ClientsFit score: 87-94\n→ Government ICT: 4 of 6 tenders\n→ Estimated win probability: 72%\n\nGenerated by Tender Intelligence | Requires HITL Approval`
    let i = 0
    const interval = setInterval(() => {
      setTypedEmail(emailText.slice(0, i))
      i++
      if (i > emailText.length) clearInterval(interval)
    }, 15)
  }

  const handleSubscribe = async () => {
    const email = emailInput.trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSubscribeError("Please enter a valid email address")
      return
    }
    setSubscribeError("")
    setSubscribing(true)
    try {
      const res = await fetch("/api/lead-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) throw new Error("Failed")
      setSubscribed(true)
    } catch (e) {
      setSubscribeError("Something went wrong. Try again or email ti@nasyhub.com.")
    } finally {
      setSubscribing(false)
    }
  }

  // Category breakdown for the "segment data" section
  const categoryCounts = [
    { name: "ICT & Technology", count: 6, value: "$15.4M", color: "bg-blue-500" },
    { name: "Government & Public", count: 8, value: "$33.1M", color: "bg-indigo-500" },
    { name: "Healthcare & Medical", count: 4, value: "$19.8M", color: "bg-green-500" },
    { name: "Defence & Security", count: 3, value: "$85.5M", color: "bg-red-500" },
    { name: "Construction & Infra", count: 4, value: "$445M", color: "bg-amber-500" },
    { name: "Education & Training", count: 3, value: "$20.2M", color: "bg-purple-500" },
  ]

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Nav */}
      <header className="border-b border-white/10 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <span className="font-semibold text-sm">Tender Intelligence</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-white/60">
            <Link href="/" className="hover:text-white transition">Home</Link>
            <Link href="/tenders" className="hover:text-white transition">Tenders</Link>
            <Link href="/demo" className="text-blue-400 font-medium">Live Demo</Link>
            <Link href="/about" className="hover:text-white transition">About</Link>
          </div>
        </div>
      </header>

      {/* Hero — Big, bold, outcome-led */}
      <section className="py-20 px-4 text-center max-w-4xl mx-auto relative">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-300 text-xs mb-6">
            <Sparkles className="w-3 h-3" /> AI agent that finds government tenders while you sleep
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-tight">
            Never miss a tender
            <br />
            <span className="text-blue-400">your competitors find</span>
          </h1>
          <p className="text-lg text-white/60 mb-8 max-w-2xl mx-auto leading-relaxed">
            Tender Intelligence monitors AusTender and all 8 state portals in real-time.
            AI matches every opportunity to your capability profile and delivers personalized alerts.
            No portal surfing. No spreadsheets. No missed deadlines.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={playDemo}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-all"
            >
              <Play className="w-4 h-4" /> See it in action
            </button>
            <Link
              href="/ti"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/15 text-white rounded-lg font-semibold transition-all"
            >
              Try the live tool <ArrowRight className="w-4 h-4" />
            </Link>
            <span className="text-xs text-white/40 px-2">No credit card. No demo call. Just the tool.</span>
          </div>
        </div>
      </section>

      {/* Live Demo Walkthrough */}
      <section className="max-w-6xl mx-auto px-4 pb-20" ref={scrollRef}>
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-12">
          {steps.map((step, i) => (
            <div key={step.id} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                i <= activeStep && isPlaying
                  ? "bg-blue-600 text-white"
                  : i < activeStep || (!isPlaying && activeStep > 0 && i < activeStep)
                  ? "bg-blue-600/20 text-blue-300"
                  : "bg-white/5 text-white/30"
              }`}>
                <step.icon className="w-3 h-3" />
                <span className="hidden sm:inline">{step.title}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`w-8 h-px ${i < activeStep ? "bg-blue-600/50" : "bg-white/10"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Demo Area */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-white/[0.04]">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/70" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
              <div className="w-3 h-3 rounded-full bg-green-500/70" />
            </div>
            <div className="flex-1 text-center text-xs text-white/30">
              {isPlaying
                ? steps[activeStep]?.title || "Complete"
                : "Click 'See it in action' to start"}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-white/30">
              <Shield className="w-3 h-3" /> HITL Security
            </div>
          </div>

          {/* Demo Content */}
          <div className="flex flex-col lg:flex-row min-h-[400px]">
            {/* Left — Agent workflow */}
            <div className="flex-1 p-6 border-r border-white/10">
              {/* Step 1: Scan */}
              <div className={`space-y-4 transition-all duration-500 ${
                activeStep === 0 && isPlaying ? "opacity-100" : activeStep > 0 ? "opacity-50" : "opacity-20"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeStep === 0 && isPlaying ? "bg-blue-600/20 animate-pulse" : "bg-white/5"}`}>
                    <Search className={`w-5 h-5 ${activeStep === 0 && isPlaying ? "text-blue-400" : "text-white/30"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Scanning sources</p>
                    <p className="text-xs text-white/50">AusTender · Tenders NSW · Tenders VIC · QTenders · Tenders WA · SA Tenders · Tenders TAS · ACT Gov · NT Tenders</p>
                  </div>
                </div>
                {activeStep === 0 && isPlaying && (
                  <div className="ml-11">
                    <div className="flex items-center gap-2 text-xs text-blue-300">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Scanning 9 government portals...</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden w-48">
                      <div className="h-full bg-blue-500 rounded-full animate-pulse" style={{ width: "60%" }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Results */}
              <div className={`mt-6 space-y-3 transition-all duration-500 ${
                activeStep >= 1 ? "opacity-100" : "opacity-20"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeStep === 1 && isPlaying ? "bg-green-600/20" : "bg-white/5"}`}>
                    <CheckCircle className={`w-5 h-5 ${activeStep >= 1 ? "text-green-400" : "text-white/30"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Found 24 matching opportunities</p>
                    <p className="text-xs text-white/50">Filtered from 128 active tenders across all portals</p>
                  </div>
                </div>
              </div>

              {/* Tender Cards */}
              <div className={`mt-4 space-y-2 transition-all duration-700 ${
                showTenders ? "opacity-100" : "opacity-0"
              }`}>
                {animatedTenders.map((tender, i) => (
                  <div
                    key={tender.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-white/[0.04] border border-white/5 hover:border-white/10 transition-all"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{tender.title}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                          tender.score >= 90
                            ? "bg-green-500/20 text-green-300"
                            : tender.score >= 80
                            ? "bg-blue-500/20 text-blue-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}>
                          {tender.score}%
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-white/40 mt-0.5">
                        <span>{tender.value}</span>
                        <span>·</span>
                        <span>{tender.agency}</span>
                        <span>·</span>
                        <span>Closes {tender.closes}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-3">
                      <span className="text-xs text-white/30">{tender.id}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Step 3: Ranking */}
              <div className={`mt-6 space-y-3 transition-all duration-500 ${
                activeStep >= 2 ? "opacity-100" : "opacity-20"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeStep === 2 && isPlaying ? "bg-purple-600/20" : "bg-white/5"}`}>
                    <BarChart3 className={`w-5 h-5 ${activeStep >= 2 ? "text-purple-400" : "text-white/30"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">ClientsFit score: 87-94% for ICT category</p>
                    <p className="text-xs text-white/50">Semantic matching against your capability profile, past wins, and certifications</p>
                  </div>
                </div>
              </div>

              {/* Step 4: Email */}
              <div className={`mt-6 space-y-3 transition-all duration-500 ${
                activeStep >= 3 ? "opacity-100" : "opacity-20"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeStep === 3 && isPlaying ? "bg-amber-600/20" : "bg-white/5"}`}>
                    <Mail className={`w-5 h-5 ${activeStep >= 3 ? "text-amber-400" : "text-white/30"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Personalized email generated</p>
                    <p className="text-xs text-white/50">Auto-drafted, ready for HITL review</p>
                  </div>
                </div>
                {showEmail && (
                  <div className="ml-11 p-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white/60 font-mono leading-relaxed whitespace-pre-wrap">
                    {typedEmail}<span className="animate-pulse text-blue-400">▌</span>
                  </div>
                )}
              </div>

              {/* Step 5: Subscribe */}
              <div className={`mt-6 space-y-3 transition-all duration-500 ${
                activeStep >= 4 || showResult ? "opacity-100" : "opacity-20"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${showResult ? "bg-green-600/20" : "bg-white/5"}`}>
                    <Bell className={`w-5 h-5 ${showResult ? "text-green-400" : "text-white/30"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Daily delivery</p>
                    <p className="text-xs text-white/50">New opportunities matching your profile — every morning</p>
                  </div>
                </div>
                {showResult && !subscribed && (
                  <div className="ml-11">
                    <p className="text-xs text-white/50 mb-2">Try it — see what you'd get tomorrow:</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="your@email.com"
                        className="flex-1 px-3 py-2 bg-white/10 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500/50"
                      />
                      <button
                        onClick={handleSubscribe}
                        disabled={subscribing}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg font-medium transition-all flex items-center gap-2 disabled:opacity-50"
                      >
                        {subscribing ? (
                          <><Loader2 className="w-3 h-3 animate-spin" /> Subscribing</>
                        ) : (
                          <>Get daily alerts <ArrowRight className="w-3 h-3" /></>
                        )}
                      </button>
                    </div>
                    {subscribeError && (
                      <p className="text-xs text-red-400 mt-2">{subscribeError}</p>
                    )}
                    <p className="text-xs text-white/30 mt-2">No credit card. Unsubscribe anytime.</p>
                  </div>
                )}
                {subscribed && (
                  <div className="ml-11 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-sm text-green-300 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" /> You're set! You'll get your first tender alert tomorrow morning.
                  </div>
                )}
              </div>
            </div>

            {/* Right — Stats Panel */}
            <div className="w-full lg:w-80 p-6 bg-white/[0.02]">
              <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-4">Live segment data</h3>
              <div className="space-y-3">
                {categoryCounts.map((cat) => (
                  <div key={cat.name} className="p-3 rounded-lg bg-white/[0.03] border border-white/5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium">{cat.name}</span>
                      <span className="text-xs text-white/50">{cat.count} active</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden mr-2">
                        <div className={`h-full ${cat.color} rounded-full`} style={{ width: `${(cat.count / 8) * 100}%` }} />
                      </div>
                      <span className="text-xs text-blue-300 font-medium">{cat.value}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
                <p className="font-medium mb-1">Updated daily</p>
                <p className="text-blue-300/70">Data from AusTender + 8 state portals. Fresh every 24 hours.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Things Nobody Else Has */}
      <section className="py-16 px-4 border-t border-white/10">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-10">Three things nobody else has</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center mb-4">
                <Target className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-3xl font-bold text-white mb-1">9</p>
              <p className="text-sm text-white/60 font-medium">portals in one scan</p>
              <p className="text-xs text-white/40 mt-2">AusTender + all 8 state portals. Your competitors are checking one at a time.</p>
            </div>
            <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="w-10 h-10 rounded-lg bg-green-600/20 flex items-center justify-center mb-4">
                <Shield className="w-5 h-5 text-green-400" />
              </div>
              <p className="text-3xl font-bold text-white mb-1">MCP</p>
              <p className="text-sm text-white/60 font-medium">deploy in your infra</p>
              <p className="text-xs text-white/40 mt-2">No data leaves your environment. No SaaS third-party risk. No ISO certification needed.</p>
            </div>
            <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="w-10 h-10 rounded-lg bg-amber-600/20 flex items-center justify-center mb-4">
                <Zap className="w-5 h-5 text-amber-400" />
              </div>
              <p className="text-3xl font-bold text-white mb-1">Free</p>
              <p className="text-sm text-white/60 font-medium">showroom, no signup</p>
              <p className="text-xs text-white/40 mt-2">Try the full tool at tenders.nasyhub.com. No demo call. No credit card. Just the product.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4">Start finding tenders today</h2>
          <p className="text-white/60 mb-8">No signup. No demo call. No commitment.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/ti"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-all"
            >
              Try the live tool <ExternalLink className="w-4 h-4" />
            </Link>
            <Link
              href="/tenders"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/15 text-white rounded-lg font-semibold transition-all"
            >
              Browse tenders <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}