import Link from 'next/link';
import { notFound } from 'next/navigation';
import { searchAusTender } from '@/lib/search-austender';

export const dynamic = 'force-dynamic';

// Same category map as the landing page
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

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = Object.values(CATEGORY_MAP).find(c => c.slug === category);
  if (!cat) return { title: 'Category Not Found' };
  return {
    title: `${cat.name} Contracts | Australian Government Procurement | Tender Intelligence`,
    description: `Browse live ${cat.name.toLowerCase()} contract awards from the Australian Government AusTender OCDS feed. ${cat.description}`,
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = Object.values(CATEGORY_MAP).find(c => c.slug === category);
  if (!cat) notFound();

  // Find which OCDS raw categories map to this slug
  const ocdsCategories = Object.entries(CATEGORY_MAP)
    .filter(([_, v]) => v.slug === category)
    .map(([k]) => k);

  // Fetch live tenders — wider window to ensure enough matches
  let liveTenders: any[] = [];
  let fetchError = '';
  try {
    liveTenders = await searchAusTender('', 60);
  } catch (e: any) {
    fetchError = e.message;
  }

  // Filter tenders by this category
  const filtered = liveTenders.filter(t => {
    const rawCat = (t.Category || '').toLowerCase().trim();
    return ocdsCategories.includes(rawCat);
  });

  const totalValue = filtered.reduce((sum: number, t: any) => sum + parseAmount(t.Value), 0);
  const sorted = [...filtered].sort((a, b) => {
    const pa = parseAmount(b.Value);
    const pb = parseAmount(a.Value);
    return pa - pb;
  });

  return (
    <div className="min-h-screen">
      {/* Hero — nasyhub Gallery */}
      <section className="bg-card border-b border-[#D6CFC2] py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <Link href="/tenders" className="text-[#8A6D46] hover:text-primary text-sm flex items-center gap-1 mb-4 font-medium">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            All Categories
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-primary mb-3 tracking-tight">{cat.name} Contracts</h1>
          <p className="text-base text-muted-foreground max-w-3xl">{cat.description}</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              href={`/ti?q=${cat.slug}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Search Contracts
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <Link href="/tenders/open" className="inline-flex items-center gap-2 px-5 py-2.5 bg-background border border-[#D6CFC2] text-primary rounded-lg font-semibold text-sm hover:bg-secondary transition-colors">
              Open Tenders
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b py-6 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
            <p className="text-sm text-slate-500">Live Contracts</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">{sorted.filter(t => parseAmount(t.Value) > 1000000).length}</p>
            <p className="text-sm text-slate-500">Over $1M</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">${(totalValue / 1_000_000).toFixed(0)}M+</p>
            <p className="text-sm text-slate-500">Total Value</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">AI</p>
            <p className="text-sm text-slate-500">Powered Analysis</p>
          </div>
        </div>
        {fetchError && (
          <p className="max-w-5xl mx-auto mt-2 text-xs text-amber-600 text-center">
            ⚠ Live feed unavailable ({fetchError}).
          </p>
        )}
      </section>

      {/* Tender List */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Live data from the AusTender OCDS API ({filtered.length} contract{filtered.length !== 1 ? 's' : ''})
          </p>
        </div>

        <div className="space-y-4">
          {sorted.map(tender => (
            <div key={tender.CNID || tender.ocid} className="bg-white rounded-xl p-5 border hover:shadow-md transition">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold text-slate-800">{tender.Title}</h2>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">{tender.description}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      🏢 {tender.Agency ? (tender.Agency.length > 35 ? tender.Agency.slice(0, 33) + '…' : tender.Agency) : ''}
                    </span>
                    <span>Published: {tender.PublishedDate ? new Date(tender.PublishedDate).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                    <span>Ref: {tender.CNID || 'N/A'}</span>
                  </div>
                  {tender.supplier && (
                    <div className="flex flex-wrap gap-1.5 mt-2 text-xs text-slate-500">
                      <span>Supplier: {tender.supplier}</span>
                    </div>
                  )}
                </div>
                <div className="text-right flex-shrink-0 w-24">
                  <p className="text-xl font-bold text-slate-800">{formatValue(tender.Value)}</p>
                  <span className="inline-block px-2 py-0.5 rounded text-xs font-medium mt-1 bg-green-100 text-green-700">
                    Live
                  </span>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && !fetchError && (
            <div className="bg-white rounded-xl p-8 border text-center">
              <p className="text-slate-500 text-lg mb-2">No contracts in this category yet</p>
              <p className="text-sm text-slate-400">Live data is loading from AusTender. Try refreshing, or browse all categories.</p>
            </div>
          )}
        </div>

        {/* AI Upsell */}
        <div className="mt-8 p-6 bg-card border border-[#D6CFC2] border border-primary/20 rounded-xl">
          <h3 className="font-bold text-lg text-slate-800 mb-2">
            Need deeper analysis?
          </h3>
          <p className="text-slate-600 mb-4">
            Tender Intelligence gives you AI-powered bid analysis, win probability scoring,
            compliance checking, and email alerts for matching opportunities. All free.
          </p>
          <div className="flex gap-3">
            <Link
              href={`/ti?category=${cat.slug}`}
              className="px-5 py-2.5 bg-primary text-white rounded-lg font-semibold hover:bg-primary transition"
            >
              Search with AI
            </Link>
            <Link
              href="/premium"
              className="px-5 py-2.5 bg-white border border-primary/20 text-primary rounded-lg font-semibold hover:bg-primary/5 transition"
            >
              Join the waitlist
            </Link>
          </div>
        </div>
      </section>

      {/* Breadcrumb */}
      <section className="max-w-5xl mx-auto px-4 py-6 text-sm text-slate-400">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/tenders" className="hover:text-primary">Tenders</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600">{cat.name}</span>
      </section>
    </div>
  );
}
