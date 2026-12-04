"use client"

import { Suspense, useState, useCallback, useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { Sidebar } from "@/components/tender-intelligence/sidebar"
import { AgentChat, Message } from "@/components/tender-intelligence/agent-chat"
import { ContextPanel, TenderData } from "@/components/tender-intelligence/context-panel"
import { InsightsPanel } from "@/components/tender-intelligence/insights-panel"
import { AboutPage } from "@/components/tender-intelligence/about-page"
import { MobileNav } from "@/components/tender-intelligence/mobile-nav"
import { DesktopBanner } from "@/components/tender-intelligence/desktop-banner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { PanelRightOpen, PanelRightClose } from "lucide-react"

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

  const runSearch = useCallback(async (userQuery: string) => {
    setIsLoading(true)
    const timestamp = Date.now()
    const userMessage: Message = { id: `msg_user_${timestamp}`, role: "user", content: userQuery, timestamp: new Date() }
    setMessages(prev => [...prev, userMessage])

    const tempMessageId = `msg_assistant_${timestamp}_${Math.random().toString(36).slice(2, 11)}`
    setMessages(prev => [
      ...prev,
      {
        id: tempMessageId,
        role: "assistant",
        content: "Querying live AusTender OCDS API...",
        timestamp: new Date(),
        steps: [{ id: "1", status: "running", label: "Connecting to AusTender OCDS API" }],
      },
    ])

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Cache-Control": "no-cache, no-store, must-revalidate" },
        body: JSON.stringify({ message: userQuery }),
      })
      const data = await response.json()

      setMessages(prev =>
        prev.map(msg =>
          msg.id === tempMessageId
            ? { id: tempMessageId, role: "assistant", content: data.content || data.error || "No results.", timestamp: new Date(), steps: data.steps }
            : msg
        )
      )

      if (data.allTenders && data.allTenders.length > 0) {
        setAllTenders(data.allTenders)
        const top = data.allTenders[0]
        setTenderData({
          ocid: top.ocid || top.CNID || "UNKNOWN",
          tender: {
            id: top.CNID || "UNKNOWN",
            title: top.Title,
            description: top.description || "Verified record from AusTender OCDS API.",
            status: top.status || "active",
            value: { amount: typeof top.ValueAmount === "number" ? top.ValueAmount : (parseFloat(top.Value?.replace(/[^0-9.-]+/g, "")) || 0), currency: "AUD" },
            procuringEntity: { name: top.Agency, id: top.CNID || "AUSTENDER" },
            tenderPeriod: {
              startDate: top.PeriodStart || top.PublishedDate || "",
              endDate: top.PeriodEnd || "",
            },
            mainProcurementCategory: top.Category,
            additionalProcurementCategories: top.ValueSource ? [`Value source: ${top.ValueSource}`] : [],
            awardCriteria: top.CprDivision || "AusTender OCDS",
            submissionMethod: top.sourceUrl ? [top.sourceUrl] : [],
          },
          buyer: { name: top.Agency, id: top.CNID || "AUSTENDER", address: { region: "Federal (Australia)", countryName: "Australia" } },
        })
      }
    } catch (error) {
      console.error(error)
      setMessages(prev =>
        prev.map(msg =>
          msg.id === tempMessageId
            ? { ...msg, content: "Error connecting to AusTender search API.", steps: [{ id: "err", status: "error", label: "Connection Failed" }] }
            : msg
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialQuery && !didRunInitial.current) {
      didRunInitial.current = true
      runSearch(initialQuery)
    }
  }, [initialQuery, runSearch])

  return (
    <>
      <DesktopBanner />
      <div className="flex h-screen w-screen bg-slate-50 dark:bg-slate-950 overflow-hidden pt-0 lg:pt-0">
        <div className="hidden md:block h-full shrink-0">
          <Sidebar activeItem={activeNavItem} onItemClick={setActiveNavItem} pendingApprovals={0} />
        </div>

        <div className="flex flex-1 min-w-0 min-h-0 relative pb-16 lg:pb-0">
          <div className="flex-1 min-w-0 min-h-0 h-full overflow-auto">
            {activeNavItem === "about" ? (
              <AboutPage />
            ) : (
              <AgentChat messages={messages} isLoading={isLoading} onSendMessage={runSearch} />
            )}
          </div>

          <Button
            size="sm"
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className="absolute right-4 bottom-20 lg:bottom-4 z-50 bg-blue-600/90 hover:bg-blue-700/90 text-white backdrop-blur-md border border-blue-400/30 shadow-lg"
          >
            {rightPanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            <span className="ml-2 font-medium">{rightPanelOpen ? "Hide" : "Context Panel"}</span>
          </Button>

          <div
            className={`${rightPanelOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"} fixed lg:static right-0 top-0 h-full w-full sm:w-[400px] lg:w-[480px] shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-40 transition-transform duration-300 ease-in-out overflow-hidden shadow-2xl lg:shadow-none`}
          >
            <div className="lg:hidden flex items-center justify-between p-4 border-b">
              <span className="font-semibold">Tender Details</span>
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
                  <ContextPanel tenderData={tenderData} allTenders={allTenders} approvalItem={null} onApprove={() => {}} onReject={() => {}} />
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
            <div className="lg:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setRightPanelOpen(false)} />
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
