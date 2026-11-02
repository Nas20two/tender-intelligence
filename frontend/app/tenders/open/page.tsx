import { Suspense } from "react"
import OpenTendersClient from "./open-tenders-client"

export const metadata = {
  title: "Open Tenders — Live Bidding Opportunities | Tender Intelligence",
  description:
    "Browse live Australian government tender opportunities open for bidding. Filter by category, agency, and deadline. Real-time open tender feed from AusTender and state portals.",
}

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-background">
      <section className="border-b bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-16 animate-pulse">
          <div className="h-4 w-24 bg-white/20 rounded mb-4" />
          <div className="h-10 w-64 bg-white/20 rounded mb-3" />
          <div className="h-5 w-96 bg-white/20 rounded" />
        </div>
      </section>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-4">
        <div className="h-10 bg-muted rounded" />
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function OpenTendersPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <OpenTendersClient />
    </Suspense>
  )
}
