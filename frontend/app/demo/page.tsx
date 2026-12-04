import { redirect } from 'next/navigation';

/**
 * Retired orphaned `/demo` page (contained legacy mock data and unbuilt state-portal claims).
 * Redirects cleanly to the live nasyhub Tender Intelligence homepage.
 */
export default function DemoRedirectPage() {
  redirect('/');
}
