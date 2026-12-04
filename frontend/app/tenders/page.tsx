import Image from 'next/image';
import Link from 'next/link';
import EmailCaptureForm from '@/components/EmailCaptureForm';
import { searchAusTender } from '@/lib/search-austender';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Australian Government Tenders & Procurement Opportunities | Tender Intelligence',
  description: 'Search and discover Australian government tender opportunities across all categories. ICT, construction, healthcare, defence, education and more. Free tender search with AI-powered analysis.',
  keywords: 'Australian tenders, government procurement, AusTender, RFT, RFP, tender opportunities, government contracts, procurement Australia',
  openGraph: {
    title: 'Australian Government Tenders & Procurement Opportunities',
    description: 'Search and discover Australian government tender opportunities across all categories. ICT, construction, healthcare, defence and more.',
    type: 'website'
  }
};

// Map AusTender procurement categories to existing category slugs/icons
const CATEGORY_MAP: Record<string, { slug: string; name: string; description: string; icon: string }> = {
  'services': { slug: 'consulting', name: 'Consulting & Professional Services', description: 'Management consulting, legal, financial advisory and professional services contracts', icon: '📋' },
  'goods': { slug: 'government', name: 'Goods & Supplies', description: 'Procurement of goods, equipment, supplies and materials for government operations', icon: '🏛' },
  'works': { slug: 'construction', name: 'Construction & Infrastructure', description: 'Building projects, civil works, roads, bridges and infrastructure development', icon: '🏗' },
  'information and communications technology': { slug: 'ict', name: 'ICT & Technology', description: 'Software, hardware, cloud services, cybersecurity and digital transformation contracts', icon: '💻' },
  'health': { slug: 'healthcare', name: 'Healthcare & Medical', description: 'Health services, medical equipment, aged care, and health infrastructure projects', icon: '🏥' },
  'defence': { slug: 'defence', name: 'Defence & Security', description: 'Defence contracts, security services, surveillance and defence technology', icon: '🛡' },
  'education': { slug: 'education', name: 'Education & Training', description: 'Education services, training programs, e-learning and education infrastructure', icon: '📚' },
  'transport': { slug: 'transport', name: 'Transport & Logistics', description: 'Transport services, fleet management, logistics and public transport projects', icon: '🚛' },
  'energy': { slug: 'energy', name: 'Energy & Environment', description: 'Renewable energy, utilities, environmental services and sustainability projects', icon: '⚡' },
};

function formatValue(val: string): string {
  if (!val || val === 'Not specified') return 'N/A';
  return val;
}

function parseAmount(s: string): number {
  if (!s || s === 'Not specified') return 0;
  const num = s.replace(/[^0-9.]/g, '');
  return parseFloat(num) || 0;
}

export default async function TendersLanding() {
  // Fetch live tenders from AusTender OCDS API
  let liveTenders: any[] = [];
  let fetchError = '';
  try {
    liveTenders = await searchAusTender('', 30);
  } catch (e: any) {
    fetchError = e.message;
  }

  // Build dynamic categories from live data
  const catMap = new Map<string, { slug: string; name: string; description: string; icon: string; count: number }>();

  for (const t of liveTenders) {
    const rawCat = (t.Category || 'services').toLowerCase().trim();
    const mapped = CATEGORY_MAP[rawCat] || CATEGORY_MAP['services'];
    const entry = catMap.get(mapped.slug);
    if (entry) {
      entry.count++;
    } else {
      catMap.set(mapped.slug, { ...mapped, count: 1 });
    }
  }

  const categories = Array.from(catMap.values())
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const recentTenders = liveTenders
    .filter(t => parseAmount(t.Value) > 10000)
    .slice(0, 5);

  const totalValue = liveTenders.reduce((sum: number, t: any) => sum + parseAmount(t.Value), 0);

  return (
    <div className="min-h-screen">
      {/* SEO Hero */}
      <section className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Image src="/ti-logo.jpg" alt="Tender Intelligence" width={64} height={64} className="rounded-xl shadow-lg" />
            <div>
              <p className="text-sm font-semibold text-blue-200 uppercase tracking-wider">Tender Intelligence</p>
              <p className="text-xs text-blue-300">AI-Powered Procurement</p>
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Australian Government Tenders & Procurement Opportunities
          </h1>
          <p className="text-lg text-blue-100 max-w-3xl leading-relaxed">
            Live data from the Australian Government's AusTender OCDS feed.
            Browse recently awarded contracts, search by keyword, and find opportunities that match your business.
          </p>
          <div className="flex flex-wrap gap-4 mt-8">
            <Link
              href="/ti"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-blue-700 rounded-lg font-semibold hover:bg-blue-50 transition"
            >
              AI-Powered Search
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-400 transition"
            >
              About Tender Intelligence
            </Link>
          </div>
          {/* Search */}
          <form action="/ti" method="GET" className="mt-8 max-w-2xl mx-auto">
            <div className="flex bg-white/10 backdrop-blur rounded-xl p-1 gap-0">
              <input
                type="text"
                name="q"
                placeholder="Search live tenders by keyword, agency, or CN ID…"
                className="flex-1 px-4 py-3 bg-white/5 text-white placeholder:text-blue-200 rounded-xl text-sm focus:outline-none focus:bg-white/20"
              />
              <button type="submit" className="px-5 py-3 bg-blue-500 hover:bg-blue-400 text-white font-semibold rounded-xl text-sm transition">
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-white border-b py-6 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <p className="text-2xl font-bold text-blue-600">{liveTenders.length}</p>
            <p className="text-sm text-slate-500">Live Contracts</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-600">{categories.length}</p>
            <p className="text-sm text-slate-500">Categories</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-600">${(totalValue / 1_000_000).toFixed(0)}M+</p>
            <p className="text-sm text-slate-500">Total Value</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-600">AI</p>
            <p className="text-sm text-slate-500">Powered Analysis</p>
          </div>
        </div>
        {fetchError && (
          <p className="max-w-5xl mx-auto mt-2 text-xs text-amber-600 text-center">
            ⚠ Live AusTender feed temporarily unavailable ({fetchError}). Please retry shortly.
          </p>
        )}
      </section>

      {/* Category Grid — only show if we have live data */}
      {categories.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold mb-8">Browse Active Contracts by Category</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map(cat => (
              <Link
                key={cat.slug}
                href={`/tenders/${cat.slug}`}
                className="block p-6 bg-white rounded-xl border hover:shadow-lg transition-shadow hover:border-blue-200"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">{cat.icon}</span>
                  <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                    {cat.count} contract{cat.count > 1 ? 's' : ''}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-slate-800 mb-2">{cat.name}</h3>
                <p className="text-sm text-slate-500 mb-3">{cat.description}</p>
                <span className="text-sm text-blue-600 font-medium flex items-center gap-1">
                  View contracts →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recent Tenders */}
      <section className="bg-slate-50 py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Recently Published Contracts</h2>
          <p className="text-sm text-slate-500 mb-6">
            Live data from the Australian Government AusTender OCDS API ({liveTenders.length} contracts in last 30 days)
          </p>
          <div className="space-y-4">
            {recentTenders.map(tender => (
              <div key={tender.CNID || tender.ocid} className="bg-white rounded-xl p-5 border hover:shadow-sm transition">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wider">
                      {(() => {
                        const rawCat = (tender.Category || 'services').toLowerCase().trim();
                        const m = CATEGORY_MAP[rawCat];
                        return m ? m.name : tender.Category;
                      })()}
                    </span>
                    <h3 className="font-semibold text-slate-800 mt-1">{tender.Title}</h3>
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">{tender.description}</p>
                    <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-500">
                      <span>{tender.Agency ? (tender.Agency.length > 30 ? tender.Agency.slice(0, 28) + '…' : tender.Agency) : ''}</span>
                      <span>Published: {tender.PublishedDate ? new Date(tender.PublishedDate).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                      <span>Ref: {tender.CNID || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-lg font-bold text-slate-800">{formatValue(tender.Value)}</p>
                    <span className="inline-block px-2 py-0.5 rounded text-xs font-medium mt-1 bg-green-100 text-green-700">
                      Published
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {recentTenders.length === 0 && !fetchError && (
              <div className="bg-white rounded-xl p-8 text-center">
                <p className="text-slate-500">Loading live data from AusTender…</p>
              </div>
            )}
          </div>
          <div className="text-center mt-8">
            <Link href="/ti" className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700">
              Search all contracts with AI analysis →
            </Link>
          </div>
        </div>
      </section>

      {/* SEO Content */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <div className="prose prose-slate max-w-none">
          <h2>About Australian Government Tenders</h2>
          <p>
            The Australian government spends over $70 billion annually on procurement across federal, state and local levels.
            Tender Intelligence helps businesses discover, analyse and respond to these opportunities efficiently.
          </p>
          <h3>Data Source</h3>
          <p>
            This page displays live contract data from the <strong>Australian Government AusTender OCDS API</strong>
            (<a href="https://api.tenders.gov.au/ocds" className="text-blue-600">api.tenders.gov.au/ocds</a>),
            publishing awarded contract notices from all federal government agencies. Data is fetched in real-time
            — what you see is what AusTender has published, not demo data.
          </p>
          <h3>What is AusTender?</h3>
          <p>
            AusTender is the Australian Government's procurement information system. It publishes all contract awards
            from federal government agencies under the Open Contracting Data Standard (OCDS). State governments
            maintain their own procurement portals including:
          </p>
          <ul>
            <li><strong>NSW:</strong> eTendering / buy.nsw</li>
            <li><strong>Victoria:</strong> Buying for Victoria</li>
            <li><strong>Queensland:</strong> QTenders</li>
            <li><strong>Western Australia:</strong> Tenders WA</li>
            <li><strong>South Australia:</strong> SA Tenders</li>
          </ul>
          <h3>Why Use Tender Intelligence?</h3>
          <p>
            Most tender search tools are basic keyword matchers. Tender Intelligence uses AI to understand your business
            and surface opportunities you would miss with traditional search. Try it free — no credit card required.
          </p>
        </div>
      </section>

      {/* Lead Capture */}
      <section className="bg-white border-y py-12 px-4">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-3">Request a Tailored Federal Renewal Slice</h2>
          <p className="text-muted-foreground mb-6">
            Leave your work email and we&apos;ll follow up to scope a verified Federal AusTender slice matched to your capability areas (nasyhub).
          </p>
          <EmailCaptureForm />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-600 text-white py-12 px-4 text-center">
        <h2 className="text-2xl font-bold mb-3">Start Finding Tenders Today</h2>
        <p className="text-blue-100 mb-6 max-w-lg mx-auto">Free to search. No credit card required.</p>
        <Link
          href="/ti"
          className="inline-flex items-center gap-2 px-8 py-3 bg-white text-blue-700 rounded-lg font-bold text-lg hover:bg-blue-50 transition"
        >
          Try AI-Powered Search
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </Link>
      </section>
    </div>
  );
}
