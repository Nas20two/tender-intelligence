import type { Metadata } from 'next'
import Script from 'next/script'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Shield } from "lucide-react"
import Link from 'next/link'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Tender Intelligence | AI-Powered Procurement',
  description: 'Enterprise-grade AI tools for government tender discovery, compliance analysis, and procurement intelligence',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground">
        {/* Umami Analytics */}
        <Script defer src="https://cloud.umami.is/script.js" data-website-id="ccb85b1d-44ef-4640-982f-693d4fa2395e" strategy="afterInteractive" />
        {/* Top Navigation */}
        <header className="sticky top-0 z-50 w-full border-b bg-white/95 dark:bg-slate-950/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <div className="max-w-7xl mx-auto flex h-14 items-center gap-4 px-4">
            <Link href="/tenders" className="flex items-center gap-2 font-bold text-sm hover:text-blue-600 transition-colors">
              <Shield className="w-5 h-5 text-blue-600" />
              <span className="hidden sm:inline">Tender Intelligence</span>
              <span className="sm:hidden">TI</span>
            </Link>

            <nav className="flex items-center gap-6 ml-8 text-sm">
              <Link href="/tenders" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                Browse Tenders
              </Link>
              <Link href="/ti" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                AI Search
              </Link>
              <Link href="/te" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                Tender Evaluator
              </Link>
              <Link href="/premium" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                Pricing
              </Link>
              <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                About
              </Link>
            </nav>

            <div className="ml-auto" />
          </div>
        </header>

        <main>
          {children}
        </main>

        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}