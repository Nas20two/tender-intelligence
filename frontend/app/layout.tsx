import type { Metadata } from 'next'
import Script from 'next/script'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import Link from 'next/link'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'nasyhub · Tender Intelligence',
  description: 'Pre-RFT Australian Federal procurement intelligence — verified AusTender OCDS contract expiry & open ATM tracking by nasyhub.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '32x32' },
      { url: '/ti-logo.jpg', sizes: '192x192' },
    ],
    apple: '/ti-logo.jpg',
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
        {/* Top Navigation — nasyhub Gallery light-mode header */}
        <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
          <div className="max-w-7xl mx-auto flex h-14 items-center gap-4 px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-sm text-foreground hover:text-primary transition-colors">
              <span className="text-[#8A6D46] font-bold">nasyhub</span>
              <span className="text-border">/</span>
              <span className="hidden sm:inline">Tender Intelligence</span>
              <span className="sm:hidden">TI</span>
            </Link>

            <nav className="flex items-center gap-6 ml-6 text-sm overflow-x-auto">
              <Link href="/tenders" className="text-muted-foreground hover:text-primary transition-colors font-medium whitespace-nowrap">
                Browse Contracts
              </Link>
              <Link href="/tenders/open" className="text-muted-foreground hover:text-primary transition-colors font-medium whitespace-nowrap">
                Open Tenders
              </Link>
              <Link href="/ti" className="text-muted-foreground hover:text-primary transition-colors font-medium whitespace-nowrap">
                Search
              </Link>
              <Link href="/premium" className="text-muted-foreground hover:text-primary transition-colors font-medium whitespace-nowrap">
                Advisory
              </Link>
              <Link href="/about" className="text-muted-foreground hover:text-primary transition-colors font-medium whitespace-nowrap">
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
