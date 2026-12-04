import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * Private gate for Tender Evaluator routes (`/te` and `/te/about`).
 * Returns HTTP 404 publicly unless `ENABLE_PRIVATE_TE=true` is explicitly set.
 */
export default function PrivateTeLayout({ children }: { children: ReactNode }) {
  if (process.env.ENABLE_PRIVATE_TE !== 'true') {
    notFound();
  }
  return <>{children}</>;
}
