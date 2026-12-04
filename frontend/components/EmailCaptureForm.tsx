"use client"

import { useState } from "react"
import { Mail, CheckCircle2, AlertCircle } from "lucide-react"

export default function EmailCaptureForm({ source = "ti-hero" }: { source?: string }) {
  const [email, setEmail] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !email.includes("@")) return
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/lead-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Failed to subscribe")
      }
      setSubmitted(true)
    } catch (err: any) {
      setError(err.message || "Something went wrong. Try again.")
    }
    setLoading(false)
  }

  if (submitted) {
    return (
      <div className="flex items-center justify-center gap-2 text-green-600 font-medium py-3">
        <CheckCircle2 className="w-5 h-5" />
        You&apos;re in! Check your inbox.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
      <div className="relative flex-1">
        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          required
          className="w-full pl-10 pr-4 py-3 bg-background text-foreground border border-[#D6CFC2] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition disabled:opacity-50"
      >
        {loading ? "Sending..." : "Request Slice"}
      </button>
      {error && <p className="text-sm text-red-500 w-full text-center">{error}</p>}
    </form>
  )
}