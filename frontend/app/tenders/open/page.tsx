import { Suspense } from "react"
import OpenTendersClient from "./open-tenders-client"

export const metadata = {
  title: "Open Tenders — Live Federal ATMs | nasyhub Tender Intelligence",
  description:
    "Browse live Australian Federal Approaches to Market open for submission on AusTender. Filter by category, agency, and closing date.",
}

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-[#D6CFC2] bg-card">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-16 animate-pulse">
          <div className="h-4 w-24 bg-muted rounded mb-4" />
          <div className="h-10 w-64 bg-muted rounded mb-3" />
          <div className="h-5 w-96 bg-muted rounded" />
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
