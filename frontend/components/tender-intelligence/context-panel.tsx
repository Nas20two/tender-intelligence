"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  Code2,
  CheckCircle,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Hash,
  Building2,
  DollarSign,
  Calendar,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"

export interface TenderData {
  ocid: string
  tender: {
    id: string
    title: string
    description: string
    status: string
    value: {
      amount: number
      currency: string
    }
    procuringEntity: {
      name: string
      id: string
    }
    tenderPeriod: {
      startDate: string
      endDate: string
    }
    mainProcurementCategory: string
    additionalProcurementCategories: string[]
    awardCriteria: string
    submissionMethod: string[]
  }
  buyer: {
    name: string
    id: string
    address: {
      region: string
      countryName: string
    }
  }
}

interface ContextPanelProps {
  tenderData: TenderData | null
  allTenders?: any[]
}

function JsonHighlight({ data }: { data: object }) {
  const json = JSON.stringify(data, null, 2)
  return (
    <pre className="text-xs font-mono p-4 bg-background border border-border rounded-lg overflow-x-auto">
      <code className="text-foreground">{json}</code>
    </pre>
  )
}

function DataCard({ label, value, icon: Icon }: { label: string; value: string; icon: React.ElementType }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-background rounded-xl border border-[#D6CFC2]">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground shrink-0 mt-0.5">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-foreground break-words leading-tight">{value}</p>
      </div>
    </div>
  )
}

export function ContextPanel({ tenderData, allTenders = [] }: ContextPanelProps) {
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<string>("details")

  const handleCopy = () => {
    if (tenderData) {
      navigator.clipboard.writeText(JSON.stringify(tenderData, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownload = () => {
    if (!tenderData) return
    const blob = new Blob([JSON.stringify(tenderData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${tenderData.tender.id || "austender-record"}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const formatCurrency = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)

  const formatDate = (dateString: string) => {
    if (!dateString) return "Not specified"
    const d = new Date(dateString)
    if (Number.isNaN(d.getTime())) return dateString
    return d.toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const sourceUrl = tenderData?.tender.submissionMethod?.[0] || ""

  return (
    <div className="flex flex-col h-full w-full bg-card">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full w-full">
        <div className="px-4 pt-4 pb-0 border-b border-border">
          <TabsList className="w-full grid grid-cols-2 h-10">
            <TabsTrigger value="details" className="text-xs gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Record Summary
            </TabsTrigger>
            <TabsTrigger value="raw" className="text-xs gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              OCDS JSON
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="details" className="flex-1 mt-0 overflow-hidden relative">
          <ScrollArea className="h-full w-full">
            {tenderData ? (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[10px] font-mono">
                      <Hash className="w-2.5 h-2.5 mr-1" />
                      {tenderData.tender.id}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-[10px]",
                        tenderData.tender.status === "active" && "bg-primary/10 text-primary"
                      )}
                    >
                      {tenderData.tender.status}
                    </Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleCopy} title="Copy JSON">
                      {copied ? <CheckCircle className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleDownload} title="Download JSON">
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-base text-primary leading-snug">{tenderData.tender.title}</h3>
                  {tenderData.tender.description && (
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {tenderData.tender.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <DataCard label="Agency" value={tenderData.tender.procuringEntity.name} icon={Building2} />
                  <DataCard
                    label="Contract Value"
                    value={
                      tenderData.tender.value.amount > 0
                        ? formatCurrency(tenderData.tender.value.amount, tenderData.tender.value.currency)
                        : "Not specified"
                    }
                    icon={DollarSign}
                  />
                  <DataCard
                    label="Contract Period"
                    value={`${formatDate(tenderData.tender.tenderPeriod.startDate)} → ${formatDate(tenderData.tender.tenderPeriod.endDate)}`}
                    icon={Calendar}
                  />
                </div>

                {sourceUrl && (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    Open raw AusTender OCDS record <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {allTenders.length > 1 && (
                  <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                    {allTenders.length} verified matches in this session — open <b>Recent Results</b> in the sidebar to inspect all rows.
                  </p>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Run a search in the chat to inspect verified AusTender OCDS details here.
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="raw" className="flex-1 mt-0 overflow-hidden relative">
          <ScrollArea className="h-full w-full p-4">
            {tenderData ? (
              <JsonHighlight data={tenderData} />
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No OCDS record selected yet.
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}
