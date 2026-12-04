"use client"

import { Suspense, useState, useCallback, useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Sidebar } from "@/components/tender-intelligence/sidebar"
import { AgentChat, Message } from "@/components/tender-intelligence/agent-chat"
import { ContextPanel, TenderData } from "@/components/tender-intelligence/context-panel"
import { InsightsPanel } from "@/components/tender-intelligence/insights-panel"
import { AboutPage } from "@/components/tender-intelligence/about-page"
import { MobileNav } from "@/components/tender-intelligence/mobile-nav"
import { DesktopBanner } from "@/components/tender-intelligence/desktop-banner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { PanelRightOpen, PanelRightClose, ExternalLink, Search } from "lucide-react"

function TenderDiscoveryContent() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get("q") || ""
  const didRunInitial = useRef(false)

  const [activeNavItem, setActiveNavItem] = useState("new-query")
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [tenderData, setTenderData] = useState<TenderData | null>(null)
  const [allTenders, setAllTenders] = useState<any[]>([])
  const [rightPanelOpen, setRightPanelOpen] = useState(false)

  const selectTender = useCallback((item: any) => {
    setTenderData({
      ocid: item.ocid || item.CNID || "UNKNOWN",
      tender: {
        id: item.CNID || "UNKNOWN",
        title: item.Title,
        description: item.description || "Verified record from AusTender OCDS API.",
        status: item.status || "active",
        value: {
          amount:
            typeof item.ValueAmount === "number"
              ? item.ValueAmount
              : parseFloat(item.Value?.replace(/[^0-9.-]+/g, "")) || 0,
          currency: "AUD",
        },
        procuringEntity: { name: item.Agency, id: item.CNID || "AUSTENDER" },
        tenderPeriod: {
          startDate: item.PeriodStart || item.PublishedDate || "",
          endDate: item.PeriodEnd || "",
        },
        mainProcurementCategory: item.Category,
        additionalProcurementCategories: item.ValueSource ? [`Value source: ${item.ValueSource}`] : [],
        awardCriteria: item.CprDivision || "AusTender OCDS",
        submissionMethod: item.sourceUrl ? [item.sourceUrl] : [],
      },
      buyer: {
        name: item.Agency,
        id: item.CNID || "AUSTENDER",
        address: { region: "Federal (Australia)", countryName: "Australia" },
      },
    })
  }, [])

  const runSearch = useCallback(
    async (userQuery: string) => {
      setIsLoading(true)
      const timestamp = Date.now()
      const userMessage: Message = { id: `msg_user_${timestamp}`, role: "user", content: userQuery, timestamp: new Date() }
      setMessages((prev) => [...prev, userMessage])

      const tempMessageId = `msg_assistant_${timestamp}_${Math.random().toString(36).slice(2, 11)}`
      setMessages((prev) => [
        ...prev,
        {
          id: tempMessageId,
          role: "assistant",
          content: "Scanning live AusTender OCDS API...",
          timestamp: new Date(),
          steps: [{ id: "1", status: "running", label: "Scanning AusTender OCDS records" }],
        },
      ])

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Cache-Control": "no-cache, no-store, must-revalidate" },
          body: JSON.stringify({ message: userQuery }),
        })
        const data = await response.json()

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === tempMessageId
              ? {
                  id: tempMessageId,
                  role: "assistant",
                  content: data.content || data.error || "No results returned.",
                  timestamp: new Date(),
                  steps: data.steps,
                }
              : msg
          )
        )

        if (data.allTenders && data.allTenders.length > 0) {
          setAllTenders(data.allTenders)
          selectTender(data.allTenders[0])
        }
      } catch (error) {
        console.error(error)
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === tempMessageId
              ? {
                  ...msg,
                  content: "Error connecting to AusTender search API.",
                  steps: [{ id: "err", status: "error", label: "Connection Failed" }],
                }
              : msg
          )
        )
      } finally {
        setIsLoading(false)
      }
    },
    [selectTender]
  )

  useEffect(() => {
    if (initialQuery && !didRunInitial.current) {
      didRunInitial.current = true
      runSearch(initialQuery)
    }
  }, [initialQuery, runSearch])

  return (
    <>
      <DesktopBanner />
      <div className="flex h-[calc(100vh-3.5rem)] w-full bg-background overflow-hidden">
        <div className="hidden md:block h-full shrink-0">
          <Sidebar activeItem={activeNavItem} onItemClick={setActiveNavItem} resultCount={allTenders.length} />
        </div>

        <div className="flex flex-1 min-w-0 min-h-0 relative pb-16 lg:pb-0">
          <div className="flex-1 min-w-0 min-h-0 h-full overflow-auto">
            {activeNavItem === "about" ? (
              <AboutPage />
            ) : activeNavItem === "tender-database" ? (
              <div className="p-6 max-w-4xl mx-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CFC2] pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#8A6D46] font-semibold">Session Results</p>
                    <h2 className="text-xl font-bold text-primary">Recent AusTender Matches ({allTenders.length})</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setActiveNavItem("new-query")} className="gap-1.5">
                      <Search className="w-3.5 h-3.5" /> New Search
                    </Button>
                    <Link
                      href="/tenders"
                      className="text-xs font-medium text-primary hover:underline px-2 py-1"
                    >
                      Full Browse View →
                    </Link>
                  </div>
                </div>
                {allTenders.length === 0 ? (
                  <div className="rounded-xl border border-[#D6CFC2] bg-card p-8 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No contracts loaded in this session yet. Run a query in Search &amp; Chat to populate verified AusTender results.
                    </p>
                    <Button size="sm" onClick={() => setActiveNavItem("new-query")}>
                      Go to Search &amp; Chat
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {allTenders.map((item) => (
                      <div
                        key={item.CNID || item.ocid}
                        className="rounded-xl border border-[#D6CFC2] bg-card p-4 flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                selectTender(item)
                                setRightPanelOpen(true)
                              }}
                              className="font-mono text-xs font-semibold text-primary hover:underline"
                            >
                              {item.CNID}
                            </button>
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-[#8A6D46] hover:underline"
                              >
                                OCDS <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <p className="font-semibold text-sm text-foreground">{item.Title}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.Agency} · {item.supplier || "Supplier N/A"}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-sm text-primary">{item.Value}</p>
                          {item.ValueSource && (
                            <p className="text-[10px] font-mono text-muted-foreground">{item.ValueSource}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <AgentChat messages={messages} isLoading={isLoading} onSendMessage={runSearch} />
            )}
          </div>

          {/* Toggle button — works identically on BOTH desktop (>=1024px) and mobile (<1024px) */}
          <Button
            size="sm"
            onClick={() => setRightPanelOpen((prev) => !prev)}
            className="absolute right-4 bottom-20 lg:bottom-4 z-50 bg-primary hover:bg-primary/90 text-primary-foreground border border-[#D6CFC2] shadow-md"
          >
            {rightPanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            <span className="ml-2 font-medium">{rightPanelOpen ? "Hide" : "Context Panel"}</span>
          </Button>

          {/* Collapsible Context Panel — genuinely opens & collapses at BOTH desktop and mobile */}
          <div
            data-testid="context-panel-drawer"
            data-open={rightPanelOpen ? "true" : "false"}
            className={`${
              rightPanelOpen
                ? "translate-x-0 lg:w-[440px] lg:border-l"
                : "translate-x-full lg:w-0 lg:border-l-0 lg:pointer-events-none"
            } fixed lg:static right-0 top-14 lg:top-0 h-[calc(100vh-3.5rem)] lg:h-full w-full sm:w-[400px] shrink-0 border-border bg-card z-40 transition-all duration-300 ease-in-out overflow-hidden shadow-xl lg:shadow-none`}
          >
            <div className="lg:hidden flex items-center justify-between p-4 border-b border-border">
              <span className="font-semibold text-primary">Tender Details</span>
              <Button variant="ghost" size="sm" onClick={() => setRightPanelOpen(false)}>
                <PanelRightClose className="w-4 h-4" />
              </Button>
            </div>
            <Tabs defaultValue="context" className="w-full h-full flex flex-col">
              <TabsList className="w-full grid grid-cols-2 rounded-none border-b shrink-0">
                <TabsTrigger value="context">Details</TabsTrigger>
                <TabsTrigger value="insights">AI Insights</TabsTrigger>
              </TabsList>
              <TabsContent value="context" className="m-0 flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto">
                  <ContextPanel tenderData={tenderData} allTenders={allTenders} />
                </div>
              </TabsContent>
              <TabsContent value="insights" className="m-0 flex-1 overflow-hidden">
                <div className="h-full overflow-y-auto p-4">
                  <InsightsPanel
                    tender={
                      tenderData
                        ? {
                            CNID: tenderData.tender.id,
                            Title: tenderData.tender.title,
                            Agency: tenderData.tender.procuringEntity.name,
                            Category: tenderData.tender.mainProcurementCategory,
                            PublishedDate: tenderData.tender.tenderPeriod.startDate,
                            Value: `$${tenderData.tender.value.amount.toLocaleString()} ${tenderData.tender.value.currency}`,
                            description: tenderData.tender.description,
                          }
                        : null
                    }
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {rightPanelOpen && (
            <div className="lg:hidden fixed inset-0 bg-black/40 z-30" onClick={() => setRightPanelOpen(false)} />
          )}
        </div>

        <MobileNav activeItem={activeNavItem} onItemClick={setActiveNavItem} />
      </div>
    </>
  )
}

export default function TenderDiscoveryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading Tender Intelligence...</div>}>
      <TenderDiscoveryContent />
    </Suspense>
  )
}
