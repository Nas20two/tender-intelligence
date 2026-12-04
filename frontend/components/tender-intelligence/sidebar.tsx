"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Database,
  Search,
  Info,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import Image from "next/image"

interface SidebarProps {
  activeItem: string
  onItemClick: (item: string) => void
  resultCount?: number
}

const navItems = [
  { id: "new-query", label: "Search & Chat", icon: Search },
  { id: "tender-database", label: "Recent Results", icon: LayoutGrid },
  { id: "about", label: "About & Coverage", icon: Info },
]

export function Sidebar({ activeItem, onItemClick, resultCount = 0 }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "flex flex-col h-full bg-card border-r border-border transition-all duration-300",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b border-border">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg shrink-0 border border-[#D6CFC2] overflow-hidden">
            <Image src="/ti-logo.jpg" alt="nasyhub Tender Intelligence" width={36} height={36} className="object-cover" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="text-sm font-semibold text-primary truncate">
                Tender Intelligence
              </h1>
              <p className="text-xs text-[#8A6D46] font-medium">nasyhub</p>
            </div>
          )}
        </div>

        {/* Navigation — every item renders a real view */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeItem === item.id
            const showCount = item.id === "tender-database" && resultCount > 0

            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onItemClick(item.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-primary hover:bg-background"
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {!collapsed && (
                      <>
                        <span className="truncate">{item.label}</span>
                        {showCount && (
                          <span
                            className={cn(
                              "ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold",
                              isActive
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : "bg-background border border-[#D6CFC2] text-primary"
                            )}
                          >
                            {resultCount}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </TooltipTrigger>
                {collapsed && (
                  <TooltipContent side="right" className="font-medium">
                    {item.label}
                  </TooltipContent>
                )}
              </Tooltip>
            )
          })}
        </nav>

        {/* Provenance Note */}
        <div className="p-3 border-t border-border">
          {!collapsed && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-background border border-[#D6CFC2]">
              <Database className="w-4 h-4 text-[#8A6D46] shrink-0" />
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-primary">AusTender OCDS</p>
                <p className="text-[10px] text-muted-foreground truncate">Federal live · findById</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="w-full mt-2 text-muted-foreground hover:text-primary"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span className="ml-2">Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  )
}
