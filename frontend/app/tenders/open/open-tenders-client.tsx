"use client"

import { useState, useMemo, useEffect, useCallback } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  differenceInHours,
  parseISO,
  isValid,
} from "date-fns"
import {
  Search,
  X,
  CalendarClock,
  ArrowUpRight,
  Filter,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import EmailCaptureForm from "@/components/EmailCaptureForm"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { categoryMeta, type OpenTender } from "@/data/open-tenders"

type UrgencyLevel = "normal" | "warning" | "critical" | "closed"

interface Urgency {
  level: UrgencyLevel
  label: string
}

function getUrgency(closeDate: string): Urgency {
  const parsed = parseISO(closeDate)
  if (!isValid(parsed)) return { level: "closed", label: "Unknown" }
  const now = new Date()
  const hours = differenceInHours(parsed, now)
  if (hours < 0) return { level: "closed", label: "Closed" }
  if (hours < 72) {
    return { level: "critical", label: `${hours}h left` }
  }
  const days = Math.ceil(hours / 24)
  if (days <= 7) {
    return { level: "warning", label: `${days} days left` }
  }
  return { level: "normal", label: `${days} days left` }
}

const urgencyStyles: Record<UrgencyLevel, string> = {
  normal: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  critical: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  closed: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
}

function CountdownBadge({ closeDate }: { closeDate: string }) {
  const [urgency, setUrgency] = useState<Urgency>(() => getUrgency(closeDate))

  useEffect(() => {
    setUrgency(getUrgency(closeDate))
    const id = setInterval(() => {
      setUrgency(getUrgency(closeDate))
    }, 60_000)
    return () => clearInterval(id)
  }, [closeDate])

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${urgencyStyles[urgency.level]}`}
      aria-live="polite"
    >
      <CalendarClock className="w-3 h-3" />
      {urgency.label}
    </span>
  )
}

function TenderCard({ tender }: { tender: OpenTender }) {
  const meta = categoryMeta[tender.category.toLowerCase()]
  return (
    <div className="group bg-card rounded-xl border p-5 hover:shadow-md transition-shadow flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {meta && (
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${meta.color}`}
              >
                {meta.name}
              </span>
            )}
            <CountdownBadge closeDate={tender.closeDate} />
          </div>
          <h3 className="font-semibold text-base leading-snug group-hover:text-blue-600 transition-colors">
            <a
              href={tender.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {tender.title}
              <ArrowUpRight className="inline w-3.5 h-3.5 ml-1 opacity-0 group-hover:opacity-60 transition-opacity" />
            </a>
          </h3>
        </div>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-2">
        {tender.description}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-auto pt-1">
        <span className="inline-flex items-center gap-1">
          <span className="font-medium text-foreground">{tender.agency}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="w-3 h-3" />
          Closes {new Date(tender.closeDate).toLocaleDateString("en-AU", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
        <span className="inline-flex items-center gap-1">
          Updated {new Date(tender.lastUpdated).toLocaleDateString("en-AU", {
            day: "numeric",
            month: "short",
          })}
        </span>
      </div>
    </div>
  )
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 px-4 text-center"
      aria-live="assertive"
    >
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Search className="w-7 h-7 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-1">No open tenders match your filters</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6">
        Try removing one filter or searching with a broader keyword to see more opportunities.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={onClear} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Clear all filters
        </Button>
        <Link
          href="/tenders"
          className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Browse all categories →
        </Link>
      </div>
    </div>
  )
}

export default function OpenTendersClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [openTenders, setOpenTenders] = useState<OpenTender[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "")
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get("category")?.split(",").filter(Boolean) || []
  )
  const [selectedAgency, setSelectedAgency] = useState(
    searchParams.get("agency") || ""
  )
  const [sortBy, setSortBy] = useState<"deadline" | "updated">("deadline")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadLiveAtms() {
      setLoading(true)
      setFetchError(null)
      try {
        const res = await fetch("/api/tenders/open?limit=100", { cache: "no-store" })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
        if (!cancelled) {
          setOpenTenders(Array.isArray(data.tenders) ? data.tenders : [])
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : "Failed to load live open tenders")
          setOpenTenders([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadLiveAtms()
    return () => {
      cancelled = true
    }
  }, [])

  // Sync URL when filters change
  const updateUrl = useCallback(
    (params: {
      q?: string
      category?: string[]
      agency?: string
      sort?: string
    }) => {
      const sp = new URLSearchParams()
      if (params.q) sp.set("q", params.q)
      if (params.category?.length) sp.set("category", params.category.join(","))
      if (params.agency) sp.set("agency", params.agency)
      if (params.sort && params.sort !== "deadline") sp.set("sort", params.sort)
      const qs = sp.toString()
      router.replace(`/tenders/open${qs ? `?${qs}` : ""}`, { scroll: false })
    },
    [router]
  )

  useEffect(() => {
    updateUrl({
      q: searchQuery,
      category: selectedCategories,
      agency: selectedAgency,
      sort: sortBy,
    })
  }, [searchQuery, selectedCategories, selectedAgency, sortBy, updateUrl])

  const allAgencies = useMemo(
    () => Array.from(new Set(openTenders.map((t) => t.agency).filter(Boolean))).sort(),
    [openTenders]
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    openTenders.forEach((t) => {
      const slug = t.category.toLowerCase()
      counts[slug] = (counts[slug] || 0) + 1
    })
    return counts
  }, [openTenders])

  const filtered = useMemo(() => {
    let list = [...openTenders]

    // Category filter
    if (selectedCategories.length > 0) {
      list = list.filter((t) =>
        selectedCategories.includes(t.category.toLowerCase())
      )
    }

    // Agency filter
    if (selectedAgency) {
      list = list.filter((t) => t.agency === selectedAgency)
    }

    // Keyword search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.agency.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
    }

    // Sort
    if (sortBy === "deadline") {
      list.sort(
        (a, b) =>
          new Date(a.closeDate).getTime() - new Date(b.closeDate).getTime()
      )
    } else if (sortBy === "updated") {
      list.sort(
        (a, b) =>
          new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
      )
    }

    return list
  }, [openTenders, selectedCategories, selectedAgency, searchQuery, sortBy])

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    )
  }

  const clearAll = () => {
    setSearchQuery("")
    setSelectedCategories([])
    setSelectedAgency("")
    setSortBy("deadline")
  }

  const hasFilters =
    searchQuery || selectedCategories.length > 0 || selectedAgency

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="border-b bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">
          <div className="flex items-center gap-3 mb-4">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-400"></span>
            </span>
            <span className="text-sm font-semibold text-blue-200 uppercase tracking-wider">
              Live Feed
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Open Tenders</h1>
          <p className="text-lg text-blue-100 max-w-2xl">
            {openTenders.length} live opportunities you can bid on right now.
            Filter by category, agency, or keyword to find tenders that match
            your business.
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="sticky top-14 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 space-y-4">
          {/* Search + Sort row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by keyword, agency, or tender title…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as typeof sortBy)}
              >
                <SelectTrigger className="w-[180px]">
                  <SlidersHorizontal className="w-4 h-4 mr-1" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deadline">Closest deadline</SelectItem>
                  <SelectItem value="updated">Recently updated</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="icon"
                className="sm:hidden"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-label="Toggle filters"
              >
                <Filter className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Category pills + Agency */}
          <div
            className={`${mobileFiltersOpen ? "block" : "hidden"} sm:block space-y-3`}
          >
            <div className="flex flex-wrap gap-2">
              {Object.entries(categoryMeta).map(([slug, meta]) => {
                const active = selectedCategories.includes(slug)
                const count = categoryCounts[slug] || 0
                return (
                  <button
                    key={slug}
                    onClick={() => toggleCategory(slug)}
                    role="button"
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary text-secondary-foreground border-border hover:bg-accent"
                    }`}
                  >
                    {meta.name}
                    <span
                      className={`text-xs ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                    >
                      ({count})
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={selectedAgency || "all"}
                onValueChange={(v) => setSelectedAgency(v === "all" ? "" : v)}
              >
                <SelectTrigger className="w-[240px]">
                  <SelectValue placeholder="All agencies" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All agencies</SelectItem>
                  {allAgencies.map((agency) => (
                    <SelectItem key={agency} value={agency}>
                      {agency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAll}
                  className="text-muted-foreground hover:text-foreground gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear all
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">{filtered.length}</span>{" "}
            tender{filtered.length !== 1 ? "s" : ""}
            {hasFilters && " with current filters"}
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Loading live open Approaches to Market from AusTender…
          </div>
        ) : fetchError ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 text-center text-sm text-amber-800">
            Live AusTender ATM feed temporarily unavailable ({fetchError}).
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState onClear={clearAll} />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((tender) => (
              <TenderCard key={tender.sourceId} tender={tender} />
            ))}
          </div>
        )}
      </section>

      {/* Footer CTA */}
      <section className="border-t bg-muted/30 py-12 px-4">
        <div className="max-w-xl mx-auto text-center space-y-3">
          <h2 className="text-xl font-bold">Request a tailored Federal slice</h2>
          <p className="text-sm text-muted-foreground">
            Leave your work email to scope a verified Federal AusTender renewal &amp; ATM brief for your capability areas (nasyhub).
          </p>
          <div className="pt-2">
            <EmailCaptureForm source="tenders-open-footer" />
          </div>
          <p className="text-xs text-muted-foreground">
            Federal AusTender live today · State portals scoped per engagement.
          </p>
        </div>
      </section>
    </div>
  )
}
